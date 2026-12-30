/** Answering what a worker asks, on the `api` and `internal` channels */
import { invoke } from '@tauri-apps/api/core'
import type { Answer, PluginRequest } from '../../../src-tauri/resources/plugin-runtime/protocol'

export const sendAnswer = async (message: Answer) => {
  try {
    await invoke('plugin_reply', { message })
  } catch (error) {
    console.error(`[PluginRuntime] Failed to answer ${message.pluginName}`, error)
  }
}

/** Replies to a request with the result of `run`, or with its error */
export const respond = async ({ channel, id, pluginName }: PluginRequest, run: () => unknown) => {
  try {
    await sendAnswer({ channel, type: 'reply', id, pluginName, result: await run() })
  } catch (error) {
    await sendAnswer({ channel, type: 'reply', id, pluginName, error: error instanceof Error ? error.message : String(error) })
  }
}
