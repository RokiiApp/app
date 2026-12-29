/** The package.json of the plugins folder, which lists the installed plugins */
import { exists, mkdir, readTextFile, writeTextFile } from '@tauri-apps/plugin-fs'
import { PLUGINS_PACKAGE_JSON_PATH, PLUGINS_PATH } from '@/common/paths'

export const readJson = async <T>(path: string) => JSON.parse(await readTextFile(path)) as T

const writePackageJson = (content: object) =>
  writeTextFile(PLUGINS_PACKAGE_JSON_PATH, JSON.stringify(content, null, 2))

export const ensurePluginsFolder = async () => {
  if (!await exists(PLUGINS_PATH)) await mkdir(PLUGINS_PATH, { recursive: true })
  if (!await exists(PLUGINS_PACKAGE_JSON_PATH)) {
    await writePackageJson({ name: 'rokii-plugins', dependencies: {} })
  }
}

type PluginsPackageJson = { dependencies?: Record<string, string> }

/** Versions of the installed plugins, by their full (scoped) name */
export const readDependencies = async () =>
  (await readJson<PluginsPackageJson>(PLUGINS_PACKAGE_JSON_PATH)).dependencies ?? {}

/** Adds or, without a version, removes a dependency */
export const setDependency = async (name: string, version?: string) => {
  const content = await readJson<PluginsPackageJson>(PLUGINS_PACKAGE_JSON_PATH)
  const dependencies = content.dependencies ?? {}

  if (version === undefined) delete dependencies[name]
  else dependencies[name] = version

  await writePackageJson({ ...content, dependencies })
}

/** The folder of a plugin is named after it, without the scope */
export const deleteScope = (name: string) => name.replace(/^@.+?\//, '')
