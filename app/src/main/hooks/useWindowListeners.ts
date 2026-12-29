import { clearSearchBar, focusSearchBar } from '@rokii/ui'
import { TauriEvent, listen } from '@tauri-apps/api/event'
import { useEffect } from 'react'
import { WindowManager } from '@/services/WindowManager'
import { useRokiiSettings } from '@/stores/rokii-settings'

const onBlur = () => {
    // Linux desktop environments can emit a blur immediately while the
    // transparent, undecorated window is being initialized.
    if (/Linux/i.test(navigator.userAgent) || /Linux/i.test(navigator.platform)) return

    const { hideOnBlur, cleanOnHide } = useRokiiSettings.getState()
    if (!hideOnBlur.value) return

    void WindowManager.hide()
    if (cleanOnHide.value) clearSearchBar()
}

const preventContextMenu = (event: Event) => event.preventDefault()

export const useWindowListeners = () => {
    const developerMode = useRokiiSettings(s => s.developerMode)

    useEffect(() => {
        const unlistenBlur = listen(TauriEvent.WINDOW_BLUR, onBlur)
        const unlistenFocus = listen(TauriEvent.WINDOW_FOCUS, () => focusSearchBar())
        window.addEventListener('contextmenu', preventContextMenu)

        return () => {
            void unlistenBlur.then(unlisten => unlisten())
            void unlistenFocus.then(unlisten => unlisten())
            window.removeEventListener('contextmenu', preventContextMenu)
        }
    }, [])

    useEffect(() => {
        const onKeyDown = onKeyDownListener(developerMode.value)
        window.addEventListener('keydown', onKeyDown)

        return () => window.removeEventListener('keydown', onKeyDown)
    }, [developerMode])
}

const onKeyDownListener = (isDevelopmentMode: boolean) => (e: KeyboardEvent) => {
    // SHORTCUTS DISABLED FOR BOTH PRODUCTION AND DEVELOPMENT

    // Print
    if (e.ctrlKey && e.code === 'KeyP') {
        e.preventDefault()
    }

    // Find
    if (e.ctrlKey && e.code === 'KeyF' || e.key === 'F3' || e.ctrlKey && e.code === 'KeyG') {
        e.preventDefault()
    }

    // Navigate with keyboard (We handle this ourselves)
    if (e.code === 'F7') {
        e.preventDefault()
    }

    // SHORTCUTS ENABLED FOR DEVELOPMENT ONLY

    if (isDevelopmentMode) return

    // Developer tools
    if (e.code === 'F12' || (e.ctrlKey && e.shiftKey && e.code === 'KeyI')) {
        e.preventDefault()
    }

    // Reload
    if (e.ctrlKey && e.code === 'KeyR' || e.key === 'F5') {
        e.preventDefault()
    }

    // View source code
    if (e.ctrlKey && e.code === 'KeyU') {
        e.preventDefault()
    }
}
