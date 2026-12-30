import { setSecretSetting } from '@/services/plugin-runtime/secretStore'
import { useExtensionSettings, type StoredSetting } from '@/stores/ExtensionSettingsStore'

/** Saves the value in the keyring, and only when it was saved in the settings */
export const saveSecretSetting = async (pluginName: string, setting: StoredSetting, value: string) => {
  await setSecretSetting(pluginName, setting.id, value)
  useExtensionSettings.getState().addSetting(pluginName, {
    ...setting,
    value: value ? Date.now() : 0
  })
}
