/**
 * Stand-in for one external plugin inside the webview.
 *
 * It manages the plugin's worker (start, settings restart, crash recovery, removal) and loads the
 * plugin's app bundles, which render in the webview and not in the worker.
 *
 * Plugin runtime chain:
 *   webview  <->  Rust  <->  Bun host  <->  plugin workers
 * See docs/PLUGIN_RUNTIME.md.
 */
import type { AppContext, AppRender, RendererBridge } from '@rokii/api/renderer'
import { convertFileSrc } from '@tauri-apps/api/core'
import type { Item } from '@/common/item'
import type { PluginAppManifest, PluginManifest, Setting } from '@rokii/api/manifest'
import { SpeechToText } from '@/services/SpeechToText'
import { readPluginFile } from './files'
import { pluginLifecycle } from './lifecycle'
import { createAppBridge } from './rendererBridge'

export const isIconPath = (icon: unknown) => typeof icon === 'string' && icon.startsWith('./')

const MAX_RESTARTS = 3
const RESTART_WINDOW_MS = 60_000

/** Searchable launcher items for the apps declared in a plugin manifest */
const toLauncherItems = (apps: PluginAppManifest[], pluginIcon?: string): Item[] =>
  apps.filter(app => app.indexed !== false).map(app => ({
    id: `app-${app.id}`,
    title: app.title || app.id,
    subtitle: app.subtitle,
    keywords: app.keywords,
    autocomplete: app.autocomplete,
    icon: app.icon ?? pluginIcon,
    open: { app: app.id }
  }))

export class ExternalPluginProxy {
  name: string
  /** Path declared in the manifest, see `resolveIcon` */
  icon?: string
  settings: Record<string, Setting>
  /** Entries shown in the launcher without running the plugin */
  launcherItems: Item[]

  /** Folder of the plugin */
  private directory: string
  /** Absolute bundle path by app id */
  private appPaths: Map<string, string>
  private workerPath?: string
  private started?: Promise<void>
  private values: Record<string, unknown> = {}
  private restarts: number[] = []
  private destroyed = false

  constructor(
    name: string,
    directory: string,
    manifest: PluginManifest,
    workerPath?: string,
    appPaths = new Map<string, string>()
  ) {
    this.name = name
    this.directory = directory
    this.icon = manifest.icon
    this.settings = manifest.settings ?? {}
    this.launcherItems = toLauncherItems(manifest.apps ?? [], this.icon)
    this.workerPath = workerPath
    this.appPaths = appPaths
  }

  /** The URL of an icon file of the plugin. Anything but a "./" path is refused. */
  resolveIcon(icon?: string): string | undefined {
    if (!icon) return undefined
    if (!isIconPath(icon)) {
      console.error(`[${this.name}] An icon must be a path starting with "./"`)
      return undefined
    }
    return convertFileSrc(`${this.directory}/${icon.slice(2)}`)
  }

  /** Creates the long lived worker and initializes it, replacing any previous one. */
  start(settings: Record<string, unknown>): Promise<void> {
    this.values = settings
    const previous = this.started?.catch(() => {})
    this.started = (async () => {
      await previous
      if (!this.workerPath || this.destroyed) return
      const secrets = Object.values(this.settings).filter(setting => setting.secret).map(setting => setting.id)
      await pluginLifecycle.start(this.name, this.workerPath, this.values, secrets)
    })()
    return this.started
  }

  /** Restarts the worker if the settings it was initialized with changed. */
  async updateSettings(settings: Record<string, unknown>): Promise<boolean> {
    if (!this.workerPath || JSON.stringify(settings) === JSON.stringify(this.values)) return false
    await this.start(settings)
    return true
  }

  /** Recreates a worker which died, giving up if it keeps doing so. */
  async recover(): Promise<boolean> {
    if (!this.workerPath || this.destroyed) return false

    const now = Date.now()
    this.restarts = this.restarts.filter(time => now - time < RESTART_WINDOW_MS)
    if (this.restarts.length >= MAX_RESTARTS) {
      console.error(`[ExternalPluginProxy] ${this.name} keeps crashing, not restarting it`)
      return false
    }
    this.restarts.push(now)

    await this.start(this.values)
    return true
  }

  /** Called on every home term change */
  async search(term: string): Promise<void> {
    if (!this.workerPath) return
    // A failed start was already reported: don't repeat it on every keystroke
    const isAvailable = await this.started?.then(() => true, () => false)
    if (isAvailable) await pluginLifecycle.search(this.name, term)
  }

  /** Imports an app bundle. The returned function renders it and returns its cleanup */
  async getApp(appId: string) {
    const path = this.appPaths.get(appId)
    if (!path) return undefined

    const source = await readPluginFile(path)
    // Apps without styles have no stylesheet
    const styles = await readPluginFile(path.replace(/\.js$/, '.css')).catch(() => '')
    const { bridge, activate } = createAppBridge(this.name)
    const render = await importApp(source, bridge)
    if (typeof render !== 'function') {
      throw new Error(`External plugin app must export defineApp(): ${this.name}/${appId}`)
    }

    return (container: HTMLElement, context: AppContext) => {
      const style = document.createElement('style')
      style.textContent = styles
      document.head.append(style)

      const deactivate = activate()
      const cleanup = render(container, context)

      return () => {
        if (typeof cleanup === 'function') cleanup()
        deactivate()
        void SpeechToText.end(this.name).catch(console.error)
        style.remove()
      }
    }
  }

  async destroy(): Promise<void> {
    this.destroyed = true
    if (!this.workerPath) return
    await this.started?.catch(() => {})
    await pluginLifecycle.stop(this.name)
  }
}

type BridgeGlobal = typeof globalThis & { __rokiiBridges?: Record<string, RendererBridge> }

/** Imports an app bundle, giving it its own `__rokiiBridge` as a module constant */
const importApp = async (source: string, bridge: RendererBridge): Promise<AppRender | undefined> => {
  const token = crypto.randomUUID()
  const bridges = ((globalThis as BridgeGlobal).__rokiiBridges ??= {})
  bridges[token] = bridge

  // On the first line of the bundle, to keep its line numbers
  const preamble = `const __rokiiBridge=globalThis.__rokiiBridges["${token}"];`
  const url = URL.createObjectURL(new Blob([preamble, source], { type: 'text/javascript' }))

  try {
    const module = await import(/* @vite-ignore */ url)
    return module.default
  } finally {
    delete bridges[token]
    URL.revokeObjectURL(url)
  }
}
