export * from './Item'
export * from './ScriptItem'
export * from './InfoItem'
export * from './AppItem'
import type { Item } from './Item'
import type { ScriptItem } from './ScriptItem'
import type { AppItem } from './AppItem'
import type { InfoItem } from './InfoItem'

export enum ItemTypes {
    SCRIPT = 'script',
    APP = 'app',
    INFO = 'info'
}

export function isScriptItem(item: Item): item is ScriptItem {
    return item.type === ItemTypes.SCRIPT
}

export function isAppItem(item: Item): item is AppItem {
    return item.type === ItemTypes.APP
}

export function isInfoItem(item: Item): item is InfoItem {
    return item.type === ItemTypes.INFO
}
