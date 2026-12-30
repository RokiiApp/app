/** The secrets of plugins which Rokii itself manages, in the OS keyring */
import { invoke } from '@tauri-apps/api/core'

/** Saves a secret setting. An empty value removes it. */
export const setSecretSetting = async (pluginName: string, settingId: string, value: string) => {
  await invoke('plugin_secret_setting_set', { pluginName, settingId, value })
}

/** Forgets the secrets of a plugin which was uninstalled */
export const clearSecrets = async (pluginName: string) => {
  await invoke('plugin_secrets_clear', { pluginName })
}
