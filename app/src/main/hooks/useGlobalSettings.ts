import { disable, enable, isEnabled } from '@tauri-apps/plugin-autostart'
import { useEffect } from 'react'
import { showTray } from '@/services/tray'
import { WindowManager } from '@/services/WindowManager'
import { useRokiiSettings, type ThemeMode } from '@/stores/rokii-settings'

const applyTheme = (theme: ThemeMode) => {
  const isDark = theme === 'dark'
  document.documentElement.classList.toggle('dark', isDark)
  document.body.classList.toggle('dark', isDark)
  document.documentElement.style.colorScheme = theme
}

const applyAutoStart = async (openAtLogin: boolean) => {
  if (await isEnabled() === openAtLogin) return
  await (openAtLogin ? enable() : disable())
}

/** Applies the settings of Rokii whenever they change */
export const useGlobalSettings = () => {
  const developerMode = useRokiiSettings(s => s.developerMode)
  const hotkey = useRokiiSettings(s => s.hotkey)
  const openAtLogin = useRokiiSettings(s => s.openAtLogin)
  const theme = useRokiiSettings(s => s.theme)

  useEffect(() => {
    const updateShortcut = async () => {
      await WindowManager.removeAllShortcuts()
      await WindowManager.setToggleShortcut(hotkey.value)
    }

    void updateShortcut()
  }, [hotkey])

  useEffect(() => applyTheme(theme.value), [theme])
  useEffect(() => showTray(developerMode.value), [developerMode])
  useEffect(() => void applyAutoStart(openAtLogin.value), [openAtLogin])
}
