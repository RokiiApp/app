import { getInstalledExtensionsInfo } from './getInstalledExtensionsInfo'
import { join } from '@tauri-apps/api/path'
import { PLUGINS_PATH } from '@/common/constants/paths'
import { PackageJson } from '@/services/PackageJson'
import { deleteScope } from '@/utils/text'

/**
 * Get list of all installed plugins with versions
 */
export const getInstalledPlugins = async () => {
  const installedExtensions = await getInstalledExtensionsInfo()

  const installedEntries = Object.entries(installedExtensions)

  const result = await Promise.all(installedEntries.map(async ([extensionName, version]) => {
    let minimumApiVersion: string | null = null

    try {
      const packageJsonPath = await join(
        PLUGINS_PATH,
        deleteScope(extensionName),
        'package.json'
      )
      const packageJson = await new PackageJson(packageJsonPath).read<{
        minimumApiVersion?: string
        rokii?: { minimumApiVersion?: string }
      }>()
      minimumApiVersion =
        packageJson.rokii?.minimumApiVersion
        ?? packageJson.minimumApiVersion
        ?? null
    } catch {
      // An installed extension without package metadata is not supported.
    }

    return {
      name: extensionName,
      installedVersion: version,
      minimumApiVersion
    }
  }))

  return result
}
