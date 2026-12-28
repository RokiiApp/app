import type { AppContext } from "./AppContext"
import type { Item } from "./items/Item"

export interface ExtensionContext extends AppContext {
    /**
     * APIs for rendering and managing items in the launcher results list.
     */
    ui: {
        /**
         * Display items in the launcher results list.
         */
        displayItems: (items: Item[]) => Promise<void>
        /**
         * Hide an item from the launcher results list by id.
         * Useful for removing temporary items such as loading placeholders.
         */
        hideItem: (id: string) => Promise<void>
        /**
         * Replace an item in the launcher results list by id.
         */
        updateItem: (id: string, item: Item) => Promise<void>
    }
    
    /**
     * The input term that the module is currently handling.
     */
    term: string
}
