/** Every plugin Rokii knows about: published in npm, installed or being developed */
import { join } from '@tauri-apps/api/path'
import { readDir } from '@tauri-apps/plugin-fs'
import { fetch } from '@tauri-apps/plugin-http'
import compareVersions from 'semver/functions/gt'
import { isApiVersionSupported } from '@/common/apiVersion'
import { PLUGINS_PATH } from '@/common/paths'
import { NPM_API_BASE } from './npm'
import { deleteScope, readDependencies, readJson } from './packageJson'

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

const SCOPE = '@rokii-plugins'
const SEARCH_URL = `${NPM_API_BASE}-/v1/search?text=rokii&scope:rokii-plugins&size=250`

type SearchResponse = {
  objects: {
    package: { name: string, version: string, description: string }
    score: { detail: { popularity: number } }
  }[]
}

type PackageManifest = { minimumApiVersion?: unknown, rokii?: { minimumApiVersion?: unknown } }

const getMinimumApiVersion = (manifest: PackageManifest) => {
  const version = manifest.rokii?.minimumApiVersion ?? manifest.minimumApiVersion
  return typeof version === 'string' ? version : null
}

const getPublishedPlugins = async () => {
  if (!navigator.onLine) return []

  try {
    const { objects }: SearchResponse = await fetch(SEARCH_URL).then(res => res.json())
    const plugins = objects
      .filter(({ package: pkg }) => pkg.name.startsWith(`${SCOPE}/`))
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
  const dependencies = await readDependencies().catch(err => {
    console.log(err)
    return {}
  })

  return Promise.all(Object.entries<string>(dependencies).map(async ([name, installedVersion]) => {
    // An installed plugin without package metadata is not supported
    const minimumApiVersion = await join(PLUGINS_PATH, deleteScope(name), 'package.json')
      .then(path => readJson<PackageManifest>(path))
      .then(getMinimumApiVersion)
      .catch(() => null)

    return { name, installedVersion, minimumApiVersion }
  }))
}

/** Plugins being developed are symlinked into the plugins folder, maybe inside a scope folder */
const getDebuggingPluginNames = async () => {
  const entries = await readDir(PLUGINS_PATH)
  const scopes = entries.filter(entry => entry.isDirectory && entry.name.startsWith('@'))

  const scoped = await Promise.all(scopes.map(async scope => {
    const children = await readDir(await join(PLUGINS_PATH, scope.name)).catch(() => [])
    return children.filter(entry => entry.isSymlink).map(entry => `${scope.name}/${entry.name}`)
  }))

  return [...entries.filter(entry => entry.isSymlink).map(entry => entry.name), ...scoped.flat()]
}

export const getPlugins = async (): Promise<PluginInfo[]> => {
  const [published, installed, debugging] = await Promise.all([
    getPublishedPlugins(),
    getInstalledPlugins(),
    getDebuggingPluginNames()
  ])

  const plugins = new Map<string, PluginInfo>()

  // Installed plugins go first, to be listed also when offline
  for (const { name, installedVersion, minimumApiVersion } of installed) {
    plugins.set(name, {
      name,
      description: '',
      lastVersion: installedVersion,
      minimumApiVersion,
      isSupported: isApiVersionSupported(minimumApiVersion),
      isDebugging: false,
      isInstalled: true,
      installedVersion,
      updateAvailable: false
    })
  }

  for (const { name, description, lastVersion, minimumApiVersion } of published) {
    const current = plugins.get(name)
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

  console.log('Debugging Plugins: ', debugging)

  // They replace any published or installed plugin of the same name
  for (const name of debugging) {
    plugins.delete(name)
    plugins.set(name, {
      name,
      description: '',
      lastVersion: 'dev',
      minimumApiVersion: null,
      isSupported: true,
      isDebugging: true,
      isInstalled: false,
      installedVersion: 'dev',
      updateAvailable: false
    })
  }

  return [...plugins.values()].filter(plugin => !BLACKLIST.includes(plugin.name))
}
