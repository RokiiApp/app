import type { SyntheticEvent } from "react"
import type { Navigation } from "../Navigation"
import { ItemTypes } from "./ItemTypes"
import { Item, type ItemParams } from "./Item"

export type ScriptRunner = (e: Event | SyntheticEvent, navigation: Navigation) => void | Promise<void>

export class ScriptItem extends Item {
    run: ScriptRunner
    readonly type = ItemTypes.SCRIPT

    constructor(action: ScriptItemParams) {
        super(action)
        this.run = action.run
    }
}

export type ScriptItemParams = ItemParams & {
    /**
     * The function that will be called when the item is selected.
     * 
     */
    run: ScriptRunner
}
