import { WindowManager } from '@/services/WindowManager'
import { useRokiiSettings } from '@/stores/rokii-settings'
import { CHANNELS } from '@/common/constants/events'
import { send } from '@/common/ipc'

export const blurListener = () => {
  // Linux desktop environments can emit a blur immediately while the
  // transparent, undecorated window is being initialized.
  if (/Linux/i.test(navigator.userAgent) || /Linux/i.test(navigator.platform)) {
      return
  }

  const hideOnBlur = useRokiiSettings.getState().hideOnBlur
  const cleanOnHide = useRokiiSettings.getState().cleanOnHide
  if (hideOnBlur.value) {
    WindowManager.hide()

    if (cleanOnHide.value) {
      send(CHANNELS.ClearInput)
    }
  }
}
