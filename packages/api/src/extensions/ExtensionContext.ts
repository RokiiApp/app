import type { Item } from "./items"
import { createContext, useContext, type ReactNode } from "react"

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
    hide: (id: string) => void
    /**
     * The input term that the user has entered.
     */
    term: string
    /**
     * A function that can be called to update the results of the extension.
     * @param id A unique identifier for the item.
     * @param item The item that will replace the current item.
     */
    update: (id: string, item: Item) => void
    /**
     * Common actions that the extension can perform.
     */
    actions: {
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
        replaceTerm: (term: string) => void
    },
    /**
     * An object containing the user settings for the extension.
     */
    settings: Record<string, any>
}
