import { on, send } from '@/common/ipc'
import { TauriEvent } from '@tauri-apps/api/event'
import { CHANNELS } from '@/common/constants/events'
import { clearSearchBar, focusSearchBar, setSearchTerm } from '@rokii/ui'

import { useEffect } from 'react'
export const useSearchBarEventsSubscription = () => {
  useEffect(() => {
    const promiseUnlistenFocus = on(TauriEvent.WINDOW_FOCUS, () => {
      focusSearchBar()
      send(CHANNELS.FocusInput)
    })
    const promiseUnlistenClear = on(CHANNELS.ClearInput, () => {
      clearSearchBar()
    })
    const promiseUnlistenShowTerm = on(CHANNELS.ShowTerm, ({ payload }) => {
      setSearchTerm(payload)
    })

    return () => {
      promiseUnlistenFocus.then(unlisten => unlisten())
      promiseUnlistenClear.then(unlisten => unlisten())
      promiseUnlistenShowTerm.then(unlisten => unlisten())
    }
  }, [])
}
