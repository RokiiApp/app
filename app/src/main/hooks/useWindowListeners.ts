import { clearSearchBar, focusSearchBar } from '@rokii/ui'
import { TauriEvent, listen } from '@tauri-apps/api/event'
import { useEffect } from 'react'
import { WindowManager } from '@/services/WindowManager'
import { useRokiiSettings } from '@/stores/rokii-settings'

// Dragging the window takes its focus, which must not hide it
let isDragging = false

const onMouseDown = (event: MouseEvent) => {
    isDragging = event.button === 0 && (event.target as Element).hasAttribute('data-tauri-drag-region')
}

// The drag swallows the `mouseup`: it is over once the mouse moves with no button pressed
const onMouseMove = (event: MouseEvent) => {
    if (event.buttons === 0) isDragging = false
}

const onBlur = () => {
    if (isDragging) return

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
        const unlistenTrayClick = listen('tray-click', () => void WindowManager.toggle())
        window.addEventListener('contextmenu', preventContextMenu)
        // Capture: Tauri stops the event when it starts a drag
        window.addEventListener('mousedown', onMouseDown, true)
        window.addEventListener('mousemove', onMouseMove)

        return () => {
            void unlistenBlur.then(unlisten => unlisten())
            void unlistenFocus.then(unlisten => unlisten())
            void unlistenTrayClick.then(unlisten => unlisten())
            window.removeEventListener('contextmenu', preventContextMenu)
            window.removeEventListener('mousedown', onMouseDown, true)
            window.removeEventListener('mousemove', onMouseMove)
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
