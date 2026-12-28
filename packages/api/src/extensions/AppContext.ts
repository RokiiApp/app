import type { Navigation } from "./Navigation"
import type { ShowToast } from "./Toast"

export interface AppContext {
    /**
     * Stack-based navigation API for extension app components.
     */
    navigation: Navigation
    /**
     * The term that was active before the app was opened.
     */
    term: string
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
    settings: Record<string, unknown>
}
