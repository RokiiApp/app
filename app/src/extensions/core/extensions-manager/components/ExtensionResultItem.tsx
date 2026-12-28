import { ExtensionManagerItem } from '../types'
import { ListItem } from '@rokii/ui'

type ExtensionResultItemProps = {
    item: ExtensionManagerItem
    isSelected: boolean
    onRun: (item: ExtensionManagerItem) => void
}

export const ExtensionResultItem = ({
    item,
    isSelected,
    onRun
}: ExtensionResultItemProps) => (
    <ListItem
        tagName="button"
        isSelected={isSelected}
        title={item.title}
        subtitle={item.subtitle}
        className="text-left cursor-pointer"
        onClick={() => onRun(item)}
    />
)
