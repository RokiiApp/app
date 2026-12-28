export type ToastType = "info" | "success" | "warning" | "error"

export interface ToastOptions {
    /**
     * The notification text.
     */
    message: string
    /**
     * Optional notification title.
     */
    title?: string
    /**
     * Optional visual type.
     */
    type?: ToastType
    /**
     * Time in milliseconds before the notification is dismissed.
     */
    duration?: number
}

export type ToastInput = string | ToastOptions
export type ShowToast = (toast: ToastInput) => Promise<void>
