/** Every plugin Rokii knows about: in the store, installed or being developed */
import compareVersions from 'semver/functions/gt'
import { isApiVersionSupported } from '@/common/apiVersion'
import { readInstalledIds, readPackageJson, toPackageName } from './installed'
import { fetchIndex } from './store'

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
    return (await fetchIndex()).map(({ id, description, version, minimumApiVersion }) =>
      ({ name: toPackageName(id), description, lastVersion: version, minimumApiVersion }))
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

  return [...plugins.values()]
}
