/** The store: the index published by RokiiApp/extensions, and installing its bundles */
import { join } from '@tauri-apps/api/path'
import { mkdir, remove, writeFile } from '@tauri-apps/plugin-fs'
import { fetch } from '@tauri-apps/plugin-http'
import { isApiVersionSupported } from '@/common/apiVersion'
import { PLUGINS_PATH } from '@/common/paths'
import { clearSecrets } from '@/services/plugin-runtime/secretStore'
import { useExtensionSettings } from '@/stores/ExtensionSettingsStore'
import { setInstallProgress, useInstallProgress } from '@/stores/InstallProgressStore'
import { sha256, unpack } from './bundle'
import { toPackageName, toPluginId } from './installed'

export const PLUGIN_INDEX_URL = 'https://plugins.rokii.dev/index.json'

/** Window event sent after an install, update or uninstall */
export const PLUGINS_CHANGED_EVENT = 'extensions-changed'

export type StoreEntry = {
  id: string
  description: string
  version: string
  minimumApiVersion: string
  url: string
  sha256: string
}

/** The id names a folder, so nothing else than kebab-case is accepted */
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/

const notifyChange = () => window.dispatchEvent(new Event(PLUGINS_CHANGED_EVENT))

const pluginFolder = (name: string) => join(PLUGINS_PATH, toPluginId(name))

const download = async (url: string) => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Request of ${url} failed with status ${response.status}`)
  return response
}

/** The body of a response, reporting the percentage received as it arrives */
const readWithProgress = async (response: Response, onProgress: (percent: number) => void) => {
  const total = Number(response.headers.get('content-length'))
  if (!total || !response.body) return new Uint8Array(await response.arrayBuffer())

  const reader = response.body.getReader()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let received = 0
  let reported = -1

  for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
    chunks.push(chunk.value)
    received += chunk.value.length
    const percent = Math.min(100, Math.floor(received / total * 100))
    if (percent !== reported) onProgress(reported = percent)
  }

  return new Uint8Array(await new Blob(chunks).arrayBuffer())
}

export const fetchIndex = async (): Promise<StoreEntry[]> => {
  const index: { formatVersion: number, plugins: StoreEntry[] } = await (await download(PLUGIN_INDEX_URL)).json()
  if (index.formatVersion !== 1) throw new Error(`Unknown format of the plugin index: ${index.formatVersion}`)

  return index.plugins.filter(entry => ID.test(entry.id) && entry.url.startsWith('https://'))
}

/** Downloads the bundle of a plugin, checking that it is the one of the index */
const downloadBundle = async (name: string) => {
  const entry = (await fetchIndex()).find(({ id }) => toPackageName(id) === name)
  if (!entry) throw new Error(`${name} is not in the store`)
  if (!isApiVersionSupported(entry.minimumApiVersion)) throw new Error(`${name} does not support this version of Rokii`)

  const bundle = await readWithProgress(await download(entry.url), percent =>
    setInstallProgress(name, { step: 'downloading', percent }))
  setInstallProgress(name, { step: 'installing' })
  if (await sha256(bundle) !== entry.sha256) throw new Error(`The file of ${name} is not the published one`)

  const files = await unpack(bundle)
  const packageJson = files.find(file => file.path.join('/') === 'package.json')
  if (!packageJson || JSON.parse(new TextDecoder().decode(packageJson.content)).name !== name) {
    throw new Error(`The file of ${name} holds another plugin`)
  }

  return files
}

const extract = async (files: Awaited<ReturnType<typeof downloadBundle>>, destination: string) => {
  for (const { path, content } of files) {
    await mkdir(await join(destination, ...path.slice(0, -1)), { recursive: true })
    await writeFile(await join(destination, ...path), content)
  }
}

/**
 * Installs the version of a plugin listed in the store
 * @param name Full name of the package, including the scope
 * @param beforeExtract Called once the bundle was checked, so that a failure changes nothing
 */
export const installPlugin = async (name: string, beforeExtract?: () => Promise<void>) => {
  // Selecting it again while it is installing does nothing
  if (useInstallProgress.getState().progress[name]) return
  setInstallProgress(name, { step: 'downloading', percent: null })

  console.group('[store] Install plugin', name)

  try {
    const files = await downloadBundle(name)
    await beforeExtract?.()
    await extract(files, await pluginFolder(name))

    console.log('Finished installing', name)
  } catch (err) {
    console.log('Error in plugin installation', err)
  } finally {
    console.groupEnd()
    setInstallProgress(name, undefined)
    notifyChange()
  }
}

/** Only the files of the old version are removed, keeping settings and secrets */
export const updatePlugin = (name: string) =>
  installPlugin(name, async () => remove(await pluginFolder(name), { recursive: true }))

export const uninstallPlugin = async (name: string) => {
  console.group('[store] Uninstall plugin', name)

  try {
    await remove(await pluginFolder(name), { recursive: true })
    useExtensionSettings.getState().deleteAllFromExtension(toPluginId(name))
    await clearSecrets(toPluginId(name))
    console.log('Finished uninstalling', name)
  } catch (err) {
    console.log('Error in plugin uninstallation', err)
  } finally {
    console.groupEnd()
    notifyChange()
  }
}
