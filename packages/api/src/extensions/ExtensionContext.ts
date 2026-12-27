import type { Item } from "./items"
import { createContext, useContext, type ReactNode } from "react"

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

/**
 * Navigate between React views in the extension window. Push a view to move forward
 * and pop it to return to the previous view.
 */
export type Navigation = {
    /**
     * Add a component to the navigation stack.
     */
    push: (element: ReactNode) => void
    /**
     * Remove the last component from the navigation stack.
     */
    pop: () => void
}

/**
 * The shared React context used for stack-based navigation.
 *
 * Rokii provides this context to both the launcher and extension components.
 */
export const NavigationContext = createContext<Navigation | null>(null)

/**
 * Get the shared stack-based navigation API.
 *
 * This hook must be used inside the Rokii navigation context.
 */
export const useNavigation = (): Navigation => {
    const navigation = useContext(NavigationContext)

    if (!navigation) {
        throw new Error("useNavigation must be used within a NavigationContext provider")
    }

    return navigation
}

export interface ExtensionContext {
    /**
     * Stack-based navigation API for extension app components.
     */
    navigation: Navigation
    /**
     * A function that can be called to display the results of the extension.
     */
    display: (items: Item[]) => Promise<void>
    /**
     * Hide result from results list by id.
     * You can use it to remove temporar results, like "loading..." placeholder
     */
    hide: (id: string) => Promise<void>
    /**
     * The input term that the user has entered.
     */
    term: string
    /**
     * A function that can be called to update the results of the extension.
     * @param id A unique identifier for the item.
     * @param item The item that will replace the current item.
     */
    update: (id: string, item: Item) => Promise<void>
    /**
     * Common actions that the extension can perform.
     */
    actions: {
        /**
         * Show a toast notification.
         */
        showToast: ShowToast
        /**
         * Copy the given text to the clipboard.
         */
        copyToClipboard: (text: string) => Promise<void>,
        /**
         * Hide the Rokii window.
         */
        hideWindow: () => Promise<void>,
        /**
         * Open the given URL in the default browser.
         */
        open: (url: string) => Promise<void>,
        /**
         * Open the given path in the file explorer.
         */
        reveal: (path: string) => Promise<void>,
        /**
         * Replace the current term with the given term.
         */
        replaceTerm: (term: string) => Promise<void>
        /**
         * Set the search bar term.
         */
        setSearchTerm: (term: string) => Promise<void>
        /**
         * Focus the search bar.
         */
        focusSearchBar: () => Promise<void>
        /**
         * Clear the search bar.
         */
        clearSearchBar: () => Promise<void>
    },
    /**
     * An object containing the user settings for the extension.
     */
    settings: Record<string, any>
}
