/** Lightweight npm client used to install and uninstall plugins, without resolving dependencies */
import { join } from '@tauri-apps/api/path'
import { mkdir, remove, writeFile } from '@tauri-apps/plugin-fs'
import { fetch } from '@tauri-apps/plugin-http'
// @ts-ignore - no types available
import untar from 'js-untar'
import { ungzip } from 'pako'
import { PLUGINS_PATH } from '@/common/paths'
import { clearSecrets } from '@/services/plugin-runtime/secretStore'
import { useExtensionSettings } from '@/stores/ExtensionSettingsStore'
import { toPluginId } from './installed'

export const NPM_API_BASE = 'https://registry.npmjs.org/'

/** Window event sent after an install, update or uninstall */
export const PLUGINS_CHANGED_EVENT = 'extensions-changed'

const notifyChange = () => window.dispatchEvent(new Event(PLUGINS_CHANGED_EVENT))

const pluginFolder = (name: string) => join(PLUGINS_PATH, toPluginId(name))

const download = async (tarballUrl: string): Promise<{ name: string, buffer: ArrayBuffer }[]> => {
  const response = await fetch(tarballUrl)
  return await untar(new Uint8Array(ungzip(await response.arrayBuffer())).buffer)
}

const extract = async (files: Awaited<ReturnType<typeof download>>, destination: string) => {
  await mkdir(await join(destination, 'dist'), { recursive: true })

  for (const file of files) {
    try {
      const path = await join(destination, ...file.name.replace(/^package\//, '').split('/').filter(Boolean))
      const parent = path.split(/[\\/]/).slice(0, -1).join(path.includes('\\') ? '\\' : '/')
      await mkdir(parent, { recursive: true })
      await writeFile(path, new Uint8Array(file.buffer))
    } catch (err) {
      console.log(`Failed to extract ${file.name}`, err)
    }
  }
}

/**
 * Installs the latest version of a package
 * @param name Full name of the package, including the scope
 * @param beforeExtract Called once the download succeeded, so that a failed one changes nothing
 */
export const installPackage = async (name: string, beforeExtract?: () => Promise<void>) => {
  console.group('[npm] Install package', name)

  try {
    const info = await fetch(`${NPM_API_BASE}${name}`).then(res => res.json())
    const version = info['dist-tags'].latest
    console.log('Version: ', version)

    const files = await download(info.versions[version].dist.tarball)
    await beforeExtract?.()
    await extract(files, await pluginFolder(name))

    console.log('Finished installing', name)
  } catch (err) {
    console.log('Error in package installation', err)
  } finally {
    console.groupEnd()
    notifyChange()
  }
}

/** Only the files of the old version are removed, keeping settings and secrets */
export const updatePackage = (name: string) =>
  installPackage(name, async () => remove(await pluginFolder(name), { recursive: true }))

export const uninstallPackage = async (name: string) => {
  console.group('[npm] Uninstall package', name)

  try {
    await remove(await pluginFolder(name), { recursive: true })
    useExtensionSettings.getState().deleteAllFromExtension(toPluginId(name))
    await clearSecrets(toPluginId(name))
    console.log('Finished uninstalling', name)
  } catch (err) {
    console.log('Error in package uninstallation', err)
  } finally {
    console.groupEnd()
    notifyChange()
  }
}
