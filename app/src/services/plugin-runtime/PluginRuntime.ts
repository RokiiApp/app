import { invoke } from '@tauri-apps/api/core'
import type { Command, Event, Reply } from '../../../src-tauri/resources/plugin-runtime/messages'

/** A command before Rust gives it its `id` */
type NewCommand = Command extends infer C ? C extends Command ? Omit<C, 'id'> : never : never

const request = async (command: NewCommand): Promise<unknown> =>
  await invoke('plugin_runtime_request', { message: command })

const PluginRuntime = {
  /** Creates the worker of a plugin, replacing any previous one */
  async start(pluginName: string, modulePath: string, settings: Record<string, unknown>): Promise<void> {
    await request({ type: 'start', pluginName, modulePath, settings })
  },

  async stop(pluginName: string): Promise<void> {
    await request({ type: 'stop', pluginName })
  },

  async search(pluginName: string, term: string): Promise<void> {
    await request({ type: 'search', pluginName, term })
  },

  /** Calls one of the `methods` of the worker */
  async call(pluginName: string, method: string, args: unknown[]): Promise<unknown> {
    return await request({ type: 'call', pluginName, method, args })
  },

  async select(pluginName: string, callbackId: string): Promise<void> {
    await request({ type: 'select', pluginName, callbackId })
  },

  /** Sends the `reply` to a worker request, or one of its `event`s */
  async answer(message: Reply | Event): Promise<void> {
    await invoke('plugin_runtime_answer', { message })
  },

  async readFile(path: string): Promise<string> {
    return await invoke<string>('plugin_runtime_read_file', { path })
  }
}

Object.freeze(PluginRuntime)

export { PluginRuntime }
