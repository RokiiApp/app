/** Lifecycle channel: Rokii runs the workers of the plugins. Plugins have no access to it. */
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { SpeechToText } from '@/services/SpeechToText'
import type { Exit, LifecycleCommand } from '../../../src-tauri/resources/plugin-runtime/protocol'
import { PLUGIN_WORKER_EXIT_EVENT } from './events'

/** A command before it gets its `channel` and `id` from Rust */
type NewCommand = LifecycleCommand extends infer C
  ? C extends LifecycleCommand ? Omit<C, 'channel' | 'id'> : never
  : never

const send = async (command: NewCommand) => {
  await invoke('plugin_lifecycle_command', { message: command })
}

export const pluginLifecycle = {
  /** Creates the worker of a plugin, replacing any previous one */
  start: (pluginName: string, modulePath: string, settings: Record<string, unknown>, secretSettings: string[] = []) =>
    send({ type: 'start', pluginName, modulePath, settings, secretSettings }),
  stop: (pluginName: string) => {
    void SpeechToText.end(pluginName).catch(console.error)
    return send({ type: 'stop', pluginName })
  },
  search: (pluginName: string, term: string) => send({ type: 'search', pluginName, term }),
  select: (pluginName: string, callbackId: string) => send({ type: 'select', pluginName, callbackId })
}

/** Tells Rokii when a worker dies, to recreate it */
export const listenToWorkerExits = () =>
  listen<Exit>('rokii:plugin-lifecycle', ({ payload: { pluginName } }) => {
    // Nobody is left to hear the transcription of a dead worker
    if (pluginName) void SpeechToText.end(pluginName).catch(console.error)
    window.dispatchEvent(new CustomEvent(PLUGIN_WORKER_EXIT_EVENT, { detail: { pluginName } }))
  })
