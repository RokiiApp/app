import { getCurrentWindow } from "@tauri-apps/api/window"
import { invoke } from '@tauri-apps/api/core'
import * as globalShortcut from "@tauri-apps/plugin-global-shortcut"
import { send } from '@/common/ipc'
import { CHANNELS } from '@/common/constants/events'
import { useRokiiSettings } from '@/stores/rokii-settings'

const currentWindow = getCurrentWindow()

export type ShortcutStatus =
    | { state: 'active'; message: string }
    | { state: 'wayland'; message: string }
    | { state: 'conflict'; message: string }
    | { state: 'error'; message: string }

let shortcutStatus: ShortcutStatus = {
    state: 'error',
    message: 'Shortcut status has not been checked'
}

const shortcutStatusListeners = new Set<(status: ShortcutStatus) => void>()

const setShortcutStatus = (status: ShortcutStatus) => {
    shortcutStatus = status
    shortcutStatusListeners.forEach(listener => listener(status))
}

const WindowManager = {
    hide() {
        return currentWindow.hide()
    },

    async toggle() {
        const cleanOnHide = useRokiiSettings.getState().cleanOnHide

        if (cleanOnHide.value && await currentWindow.isVisible()) {
            send(CHANNELS.ClearInput)
        }

        await invoke('toggle_window_visibility')
    },

    getShortcutStatus() {
        return shortcutStatus
    },

    subscribeShortcutStatus(listener: (status: ShortcutStatus) => void) {
        shortcutStatusListeners.add(listener)
        listener(shortcutStatus)
        return () => {
            shortcutStatusListeners.delete(listener)
        }
    },

    async setToggleShortcut(newHotkey: string): Promise<ShortcutStatus> {
        try {
            if (await invoke<string>('get_linux_session_type') === 'wayland') {
                setShortcutStatus({
                    state: 'wayland',
                    message: 'Wayland: use your desktop settings to bind the Rokii "Toggle" desktop action.'
                })
                return shortcutStatus
            }

            await globalShortcut.register(newHotkey, (e => {
                e.state === 'Pressed' && WindowManager.toggle()
            }))

            if (!await globalShortcut.isRegistered(newHotkey)) {
                setShortcutStatus({
                    state: 'conflict',
                    message: 'Shortcut is unavailable. It may already be used by another application.'
                })
                return shortcutStatus
            }

            setShortcutStatus({
                state: 'active',
                message: `Active: ${newHotkey}`
            })
            return shortcutStatus
        } catch (e) {
            console.error(e)
            setShortcutStatus({
                state: 'error',
                message: e instanceof Error ? e.message : 'The shortcut could not be registered.'
            })
            return shortcutStatus
        }
    },

    async removeToggleShortcut(hotkey: string) {
        try {
            await globalShortcut.unregister(hotkey)
        } catch (e) {
            console.error(e)
        }
    },

    async removeAllShortcuts() {
        try {
            await globalShortcut.unregisterAll()
        } catch (e) {
            console.error(e)
        }
    }
}

Object.freeze(WindowManager)

export { WindowManager }
