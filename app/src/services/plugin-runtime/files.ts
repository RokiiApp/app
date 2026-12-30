import { invoke } from '@tauri-apps/api/core'

/** Reads a file of the plugins folder */
export const readPluginFile = async (path: string) =>
  await invoke<string>('plugin_runtime_read_file', { path })
