import type { PluginInfo } from '@/services/plugins/catalog'
import { installPlugin, uninstallPlugin, updatePlugin } from '@/services/plugins/store'
import { formatInstallProgress, useInstallProgress, type InstallProgress } from '@/stores/InstallProgressStore'

const getGroup = (plugin: PluginInfo) => {
  if (!plugin.isSupported) return '⛔ Unsupported'
  if (plugin.isDebugging) return '🐛 Debugging'
  if (plugin.updateAvailable) return '🆕 Update available'
  if (plugin.isInstalled) return '💫 Installed'
  if (plugin.name) return '🔎 Available'
  return '🔌 Other'
}

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)
const formatName = (name: string) => (name.match(/\S+/g) ?? []).map(capitalize).join(' ')

const formatVersion = (plugin: PluginInfo) => plugin.updateAvailable
  ? `${plugin.installedVersion ?? ''} → ${plugin.lastVersion}`
  : plugin.lastVersion

/** What selecting a plugin does */
const run = (plugin: PluginInfo) => {
  // Its files are being written: it can't be uninstalled or installed again yet
  if (useInstallProgress.getState().progress[plugin.name]) return

  if (!plugin.isSupported) {
    if (plugin.isInstalled) void uninstallPlugin(plugin.name)
    return
  }

  if (plugin.updateAvailable) void updatePlugin(plugin.name)
  else if (plugin.isInstalled) void uninstallPlugin(plugin.name)
  else void installPlugin(plugin.name)
}

/** The rows of the list, with those of the same group together */
export const toListItems = (plugins: PluginInfo[], progress: Record<string, InstallProgress | undefined>) =>
  Object.entries(Object.groupBy(plugins, getGroup)).flatMap(([group, members = []]) =>
    members.map(plugin => ({
      id: plugin.name,
      title: formatName(plugin.name),
      subtitle: plugin.description.trim() || formatVersion(plugin),
      group,
      status: progress[plugin.name] && formatInstallProgress(progress[plugin.name]!),
      run: () => run(plugin)
    })))
