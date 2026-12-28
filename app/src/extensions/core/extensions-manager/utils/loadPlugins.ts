import type { ExtensionInfo } from '../types'
import compareVersions from 'semver/functions/gt'
import { getNPMPlugins } from './getNpmPlugins'
import { getInstalledPlugins } from './getInstalledPlugins'
import getDebuggingPlugins from './getDebuggingPlugins'
import { PLUGINS_BLACKLIST } from '../constants'
import { ROKII_API_VERSION } from '@rokii/api'
import { isApiVersionSupported } from '@/utils/extensions/apiCompatibility'

export const getPlugins = async (): Promise<ExtensionInfo[]> => {
  const [available, installed, debuggingExtensionNames] = await Promise.all([
    getNPMPlugins(),
    getInstalledPlugins(),
    getDebuggingPlugins()
  ])

  const objInfo: Record<string, ExtensionInfo> = {}

  // To ensure offline support, we first add the installed info
  for (let { name, installedVersion, minimumApiVersion } of installed) {
    objInfo[name] = {
      name,
      description: "",
      lastVersion: installedVersion,
      minimumApiVersion,
      isSupported: isApiVersionSupported(ROKII_API_VERSION, minimumApiVersion),
      isDebugging: false,
      isInstalled: true,
      installedVersion,
      updateAvailable: false
    }
  }


  for (let { name, description, lastVersion, minimumApiVersion } of available) {
    // If there is an installed version, we overwritte the current info
    const extensionInstalledInfo = objInfo[name]
    if (extensionInstalledInfo) {
      objInfo[name] = {
        ...extensionInstalledInfo,
        description,
        lastVersion,
        minimumApiVersion,
        isSupported: isApiVersionSupported(
          ROKII_API_VERSION,
          minimumApiVersion
        ),
        updateAvailable:
          isApiVersionSupported(ROKII_API_VERSION, minimumApiVersion)
          && compareVersions(lastVersion, extensionInstalledInfo.installedVersion!)
      }

    }
    // If there is not installed version, we just use the remote info
    else {
      objInfo[name] = {
        name,
        description,
        minimumApiVersion,
        isSupported: isApiVersionSupported(ROKII_API_VERSION, minimumApiVersion),
        isInstalled: false,
        installedVersion: null,
        lastVersion,
        isDebugging: false,
        updateAvailable: false
      }
    }
  }

  const pluginsList = Object.values(objInfo)

  console.log('Debugging Plugins: ', debuggingExtensionNames)

  const debuggingExtensions: ExtensionInfo[] = debuggingExtensionNames.map((name) => ({
    name,
    description: '',
    lastVersion: 'dev',
    minimumApiVersion: null,
    isSupported: true,
    installedVersion: 'dev',
    isDebugging: true,
    isInstalled: false,
    updateAvailable: false
  }))

  const pluginsListWithoutDebugging = pluginsList.filter(p => !debuggingExtensions.some(d => d.name === p.name))

  const allExtensions = [...pluginsListWithoutDebugging, ...debuggingExtensions]

  const extensions = allExtensions.filter((plugin) => !PLUGINS_BLACKLIST.includes(plugin.name))

  return extensions
}
