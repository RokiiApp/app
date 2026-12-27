import type { ShowToast, ToastInput } from "./ExtensionContext"

export const SHOW_TOAST_EVENT = "show-toast"

export const showToast: ShowToast = async (toast) => {
    if (typeof window === "undefined") return

    window.dispatchEvent(new CustomEvent<ToastInput>(SHOW_TOAST_EVENT, {
        detail: toast
    }))
}

export type UseToast = ShowToast & {
    showToast: ShowToast
}

/**
 * Get the function used to show toast notifications.
 */
export const useToast = (): UseToast => {
    const toast = showToast as UseToast
    toast.showToast = showToast
    return toast
}
