import type { ExtensionModule } from "../ExtensionModule"
import type { ItemParams } from "./Item"
import { Item } from "./Item"
import { ItemTypes } from "./ItemTypes"

export class AppItem extends Item {
    readonly type = ItemTypes.APP
    appName: string

    constructor(action: AppItemParams) {
        super(action)
        this.appName = action.appName
    }
}

export type AppItemParams = ItemParams & {
    /**
     * The name of the app that will be launched when the item is selected.
     * This name must match the name of the app in the {@link ExtensionModule.apps} object.
     */
    appName: string,
}
