import type { ToastInput } from '@rokii/api/renderer'

export const SHOW_TOAST_EVENT = 'show-toast'

export const showToast = async (toast: ToastInput) => {
  window.dispatchEvent(new CustomEvent<ToastInput>(SHOW_TOAST_EVENT, { detail: toast }))
}
