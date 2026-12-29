import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { StoredSetting } from './ExtensionSettingsStore'

export type ThemeMode = 'light' | 'dark'

export type RokiiSettings = {
  hotkey: StoredSetting<string>
  theme: StoredSetting<ThemeMode>
  developerMode: StoredSetting<boolean>
  /** Clear the input when the window is hidden */
  cleanOnHide: StoredSetting<boolean>
  /** Select the input when the window is shown */
  selectOnShow: StoredSetting<boolean>
  /** Hide the window when it loses focus */
  hideOnBlur: StoredSetting<boolean>
  openAtLogin: StoredSetting<boolean>
}

const defaultSettings: RokiiSettings = {
  hotkey: { id: 'rokii.hotkey', label: 'Hotkey', value: 'Control+Space' },
  theme: {
    id: 'rokii.theme',
    label: 'Theme',
    value: 'light',
    options: [{ label: 'Light', value: 'light' }, { label: 'Dark', value: 'dark' }]
  },
  developerMode: { id: 'rokii.developerMode', label: 'Developer mode', description: 'Enable developer mode', value: false },
  cleanOnHide: { id: 'rokii.cleanOnHide', label: 'Clear input on hide', value: false },
  selectOnShow: { id: 'rokii.selectOnShow', label: 'Select input on show', value: false },
  hideOnBlur: { id: 'rokii.hideOnBlur', label: 'Hide window on blur', value: true },
  openAtLogin: { id: 'rokii.openAtLogin', label: 'Open at login', value: false }
}

type RokiiSettingsStore = RokiiSettings & {
  setSetting: <T extends keyof RokiiSettings>(name: T, value: RokiiSettings[T]) => void
}

export const useRokiiSettings = create<RokiiSettingsStore>()(
  persist(
    (set) => ({
      ...defaultSettings,
      setSetting: (name, value) => set({ [name]: value })
    }),
    { name: 'rokii-settings' }
  )
)
