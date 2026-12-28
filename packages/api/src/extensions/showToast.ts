import type { ShowToast, ToastInput } from "./Toast"

export const SHOW_TOAST_EVENT = "show-toast"

export const showToast: ShowToast = async (toast) => {
    if (typeof window === "undefined") return

    window.dispatchEvent(new CustomEvent<ToastInput>(SHOW_TOAST_EVENT, {
        detail: toast
    }))
}
