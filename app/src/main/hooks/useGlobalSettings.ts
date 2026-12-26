import { useEffect } from "react"
import { changeTheme } from "../utils/changeTheme"
import { AutoStart } from "@/services/AutoStart"
import { useRokiiSettings } from "@/stores/rokii-settings"
import { WindowManager } from "@/services/WindowManager"
import { TrayMenu } from "@/services/TrayMenu"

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

    useEffect(() => {
        changeTheme(theme.value)
    }, [theme])

    useEffect(() => {
        const menuType = developerMode.value ? "development" : "standard"

        const rokiiTray = TrayMenu.create(menuType)

        return () => {
            rokiiTray.then(trayMenu => trayMenu.delete())
        }
    }, [developerMode])

    useEffect(() => {
        AutoStart.set(openAtLogin.value)
    }, [openAtLogin])
}
