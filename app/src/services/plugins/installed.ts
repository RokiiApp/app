/**
 * The installed plugins are the folders of the plugins folder. The name of each
 * folder is the id of its plugin, unique because it is its npm name in our scope.
 */
import { join } from '@tauri-apps/api/path'
import { exists, mkdir, readDir, readTextFile } from '@tauri-apps/plugin-fs'
import { PLUGINS_PATH } from '@/common/paths'

export const PLUGIN_SCOPE = '@rokii-plugins'

export const toPackageName = (id: string) => `${PLUGIN_SCOPE}/${id}`
export const toPluginId = (packageName: string) => packageName.slice(PLUGIN_SCOPE.length + 1)

export const ensurePluginsFolder = async () => {
  if (!await exists(PLUGINS_PATH)) await mkdir(PLUGINS_PATH, { recursive: true })
}

export const readInstalledIds = async () =>
  (await readDir(PLUGINS_PATH)).filter(entry => entry.isDirectory).map(entry => entry.name)

export const readPackageJson = async <T>(id: string) =>
  JSON.parse(await readTextFile(await join(PLUGINS_PATH, id, 'package.json'))) as T
