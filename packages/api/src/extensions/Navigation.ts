import { createContext, useContext, type ReactNode } from "react"

/**
 * Navigate between views in the extension window. Push a view to move forward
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
