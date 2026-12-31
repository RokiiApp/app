/** Every plugin Rokii knows about: published in npm, installed or being developed */
import { fetch } from '@tauri-apps/plugin-http'
import compareVersions from 'semver/functions/gt'
import { isApiVersionSupported } from '@/common/apiVersion'
import { NPM_API_BASE } from './npm'
import { PLUGIN_SCOPE, readInstalledIds, readPackageJson, toPackageName } from './installed'

export type PluginInfo = {
  name: string
  description: string
  lastVersion: string
  minimumApiVersion: string | null
  isSupported: boolean
  isDebugging: boolean
  isInstalled: boolean
  installedVersion: string | null
  updateAvailable: boolean
}

/** Plugins to hide, e.g. republished under our scope. Must match the `name` of their package.json */
const BLACKLIST: readonly string[] = []

const SEARCH_URL = `${NPM_API_BASE}-/v1/search?text=rokii&scope:rokii-plugins&size=250`

type SearchResponse = {
  objects: {
    package: { name: string, version: string, description: string }
    score: { detail: { popularity: number } }
  }[]
}

type PackageManifest = {
  version?: string
  private?: boolean
  minimumApiVersion?: unknown
  rokii?: { minimumApiVersion?: unknown }
}

const getMinimumApiVersion = (manifest: PackageManifest) => {
  const version = manifest.rokii?.minimumApiVersion ?? manifest.minimumApiVersion
  return typeof version === 'string' ? version : null
}

const getPublishedPlugins = async () => {
  if (!navigator.onLine) return []

  try {
    const { objects }: SearchResponse = await fetch(SEARCH_URL).then(res => res.json())
    const plugins = objects
      .filter(({ package: pkg }) => pkg.name.startsWith(`${PLUGIN_SCOPE}/`))
      .toSorted((a, b) => b.score.detail.popularity - a.score.detail.popularity)

    return await Promise.all(plugins.map(async ({ package: { name, version, description } }) => {
      const url = `${NPM_API_BASE}${encodeURIComponent(name)}/${encodeURIComponent(version)}`
      const minimumApiVersion = await fetch(url)
        .then(res => res.json())
        .then(getMinimumApiVersion)
        .catch(err => {
          console.log(`Failed to read minimum API version for ${name}`, err)
          return null
        })

      return { name, description, lastVersion: version, minimumApiVersion }
    }))
  } catch (err) {
    console.log(err)
    return []
  }
}

const getInstalledPlugins = async () => {
  const ids = await readInstalledIds().catch(err => {
    console.log(err)
    return []
  })

  return Promise.all(ids.map(async id => {
    // An installed plugin without package metadata is not supported
    const manifest = await readPackageJson<PackageManifest>(id).catch(() => null)

    return {
      name: toPackageName(id),
      installedVersion: manifest?.version ?? '0.0.0',
      minimumApiVersion: manifest ? getMinimumApiVersion(manifest) : null,
      // Published plugins are not private: `rokii-build dev` marks the copies it makes
      isDebugging: manifest?.private === true
    }
  }))
}

export const getPlugins = async (): Promise<PluginInfo[]> => {
  const [published, installed] = await Promise.all([getPublishedPlugins(), getInstalledPlugins()])

  const plugins = new Map<string, PluginInfo>()

  // Installed plugins go first, to be listed also when offline
  for (const { name, installedVersion, minimumApiVersion, isDebugging } of installed) {
    plugins.set(name, {
      name,
      description: '',
      lastVersion: installedVersion,
      minimumApiVersion,
      isSupported: isApiVersionSupported(minimumApiVersion),
      isDebugging,
      isInstalled: true,
      installedVersion,
      updateAvailable: false
    })
  }

  for (const { name, description, lastVersion, minimumApiVersion } of published) {
    const current = plugins.get(name)
    // A published version never replaces the one being developed
    if (current?.isDebugging) continue
    const supported = isApiVersionSupported(minimumApiVersion)

    plugins.set(name, {
      name,
      description,
      lastVersion,
      minimumApiVersion,
      isSupported: supported,
      isDebugging: false,
      isInstalled: current?.isInstalled ?? false,
      installedVersion: current?.installedVersion ?? null,
      updateAvailable: !!current && supported && compareVersions(lastVersion, current.installedVersion!)
    })
  }

  return [...plugins.values()].filter(plugin => !BLACKLIST.includes(plugin.name))
}
