import { PLUGINS_PATH } from "@/common/constants/paths"

export const getExtensionNameFromPath = (pluginPath: string) => {
  const normalizedPluginPath = pluginPath.replace(/\\/g, '/')
  const normalizedPluginsPath = PLUGINS_PATH.replace(/\\/g, '/').replace(/\/$/, '')
  
  const relativePath = normalizedPluginPath
    .replace(normalizedPluginsPath, '')
    .replace(/^\/+/, '')
  
    const pluginName = relativePath.split('/')[0] as string

  return pluginName
}
