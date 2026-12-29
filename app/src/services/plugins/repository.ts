import { join } from '@tauri-apps/api/path'
import { exists } from '@tauri-apps/plugin-fs'
import { PLUGINS_PATH } from '@/common/paths'
import { CORE_SOURCES } from '@/extensions/core'
import { PLUGIN_WORKER_EXIT_EVENT, REFRESH_RESULTS_EVENT } from '@/services/plugin-runtime/events'
import type { ExternalPluginProxy } from '@/services/plugin-runtime/ExternalPluginProxy'
import { consolidateSettings, settingValues, useExtensionSettings } from '@/stores/ExtensionSettingsStore'
import { loadPlugin } from './loadPlugin'
import { deleteScope, ensurePluginsFolder, readDependencies } from './packageJson'
import { watchPluginsFolder } from './watcher'

/** Time without changes before a restart caused by editing settings */
const SETTINGS_DEBOUNCE_MS = 800

type Listener = (change: 'loaded' | 'removed', name: string) => void

const reservedNames = new Set<string>(Object.values(CORE_SOURCES))

/**
 * Keeps the installed plugins loaded, following the changes of the plugins folder.
 * Consumers can subscribe to know when a plugin is loaded or removed.
 */
class PluginRepository {
  private plugins: Record<string, ExternalPluginProxy> = {}
  private listeners = new Set<Listener>()
  /** Pending changes by plugin name, so that they never overlap */
  private queues = new Map<string, Promise<void>>()
  private settingsTimers = new Map<string, ReturnType<typeof setTimeout>>()

  async init() {
    await ensurePluginsFolder()
    window.addEventListener(PLUGIN_WORKER_EXIT_EVENT, this.onWorkerExit)
    await this.loadInstalled()
    useExtensionSettings.subscribe(() => this.onSettingsChanged())

    void watchPluginsFolder(entry => {
      // The list of installed plugins changed: any of them may be affected
      const isList = entry === 'package.json'
      const names = isList ? Object.keys(this.plugins) : [entry]
      for (const name of names) this.enqueue(name, () => this.reconcile(name, !isList))
    })
  }

  get(name: string) {
    return this.plugins[name]
  }

  names() {
    return Object.keys(this.plugins)
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  private enqueue(name: string, task: () => Promise<void>) {
    const next = (this.queues.get(name) ?? Promise.resolve())
      .then(task)
      .catch(error => console.error(`[PluginRepository] - Error updating ${name}`, error))
    this.queues.set(name, next)
  }

  /** Makes the loaded plugin match what is on disk. `filesChanged` reloads it if it is loaded */
  private async reconcile(name: string, filesChanged: boolean) {
    if (reservedNames.has(name)) return

    const isPresent = await exists(await join(PLUGINS_PATH, name))
    // Installing or removing a plugin must not restart the others
    if (isPresent && !filesChanged && this.plugins[name]) return

    const next = isPresent ? await loadPlugin(name) : null

    if (next) {
      console.log('[PluginRepository] - Loading plugin: ', name)
      await this.unload(name)
      this.load(next)
      return
    }

    // Unreadable but present: most likely a half written update, keep what is running
    const isInstalled = await this.isInstalled(name)
    if (isPresent && isInstalled) return

    if (this.plugins[name]) {
      console.log('[PluginRepository] - Plugin removed: ', name)
      await this.unload(name)
    }

    // Settings are only forgotten on uninstall, not while files are being replaced
    if (!isInstalled) useExtensionSettings.getState().deleteAllFromExtension(name)
  }

  private async isInstalled(name: string) {
    try {
      return Object.keys(await readDependencies()).map(deleteScope).includes(name)
    } catch {
      // Being written right now: assume nothing was uninstalled
      return true
    }
  }

  private async loadInstalled() {
    const dependencies = await readDependencies().catch(error => {
      console.log(error)
      return {}
    })

    const plugins = await Promise.all(Object.keys(dependencies).map(name => loadPlugin(deleteScope(name))))

    for (const plugin of plugins) {
      if (!plugin) continue
      if (reservedNames.has(plugin.name)) {
        console.error(`[PluginRepository] - Plugin name already used by Rokii: ${plugin.name}`)
        continue
      }
      this.load(plugin)
    }
  }

  private async unload(name: string) {
    const plugin = this.plugins[name]
    if (!plugin) return

    delete this.plugins[name]
    await plugin.destroy().catch(error => {
      console.error(`Error destroying plugin: ${name}`, error)
    })

    this.listeners.forEach(listener => listener('removed', name))
  }

  private load(plugin: ExternalPluginProxy) {
    this.plugins[plugin.name] = plugin

    const settingsStore = useExtensionSettings.getState()
    const settings = consolidateSettings(plugin.settings, settingsStore.getAllFromExtension(plugin.name))
    settingsStore.addSettings(plugin.name, settings)

    // Not awaited: a slow plugin must not delay the others
    void plugin.start(settingValues(settings)).catch(error => {
      console.error(`Error initializing plugin: ${plugin.name}`, error)
    })

    this.listeners.forEach(listener => listener('loaded', plugin.name))
  }

  private onSettingsChanged() {
    for (const name of this.names()) {
      clearTimeout(this.settingsTimers.get(name))
      this.settingsTimers.set(name, setTimeout(() => {
        const values = settingValues(useExtensionSettings.getState().getAllFromExtension(name))
        this.enqueue(name, async () => {
          if (await this.plugins[name]?.updateSettings(values)) this.refreshResults(name)
        })
      }, SETTINGS_DEBOUNCE_MS))
    }
  }

  private onWorkerExit = (event: Event) => {
    // Without a name, the whole Bun host exited
    const { pluginName } = (event as CustomEvent<{ pluginName?: string }>).detail

    for (const name of pluginName ? [pluginName] : this.names()) {
      this.enqueue(name, async () => {
        if (await this.plugins[name]?.recover()) this.refreshResults(name)
      })
    }
  }

  private refreshResults(pluginName: string) {
    window.dispatchEvent(new CustomEvent(REFRESH_RESULTS_EVENT, { detail: { pluginName } }))
  }
}

export const pluginRepository = new PluginRepository()
