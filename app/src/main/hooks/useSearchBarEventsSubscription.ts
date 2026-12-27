import { on, send } from '@/common/ipc'
import { useInputStore } from '@/stores/InputStore'
import { TauriEvent } from '@tauri-apps/api/event'
import { CHANNELS } from '@/common/constants/events'

import { useEffect } from 'react'
import { useRokiiSettings } from '@/stores/rokii-settings'
export const useSearchBarEventsSubscription = (mainInput: React.RefObject<HTMLInputElement>) => {
  const updateTerm = useInputStore(s => s.updateTerm)
  const selectOnShow = useRokiiSettings(s => s.selectOnShow)

  const handleShowEvent = () => {
    send(CHANNELS.FocusInput)

    if (selectOnShow.value) {
      mainInput.current?.select()
    }
  }

  const cleanup = () => {
    window.removeEventListener('beforeunload', cleanup)
  }

  useEffect(() => {
    if (!mainInput) return

    // Cleanup event listeners on unload
    // NOTE: when page refreshed (location.reload) componentWillUnmount is not called
    window.addEventListener('beforeunload', cleanup)

    const promiseUnlistenFocus = on(TauriEvent.WINDOW_FOCUS, handleShowEvent)
    const promiseUblistenClear = on(CHANNELS.ClearInput, () => updateTerm(''))
    const promiseUnlistenShowterm =  on(CHANNELS.ShowTerm, ({ payload }) => updateTerm(payload))

    // function to be called when unmounted
    return () => {
      cleanup()
      promiseUnlistenFocus.then(unlisten => unlisten())
      promiseUblistenClear.then(unlisten => unlisten())
      promiseUnlistenShowterm.then(unlisten => unlisten())
    }
  }, [mainInput])
}
