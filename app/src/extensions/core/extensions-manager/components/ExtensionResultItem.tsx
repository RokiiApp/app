import { ExtensionManagerItem } from '../types'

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
    <button
        type="button"
        className={`w-full min-h-12 rounded-lg px-2 py-1.5 mb-1 text-left ${
            isSelected ? 'bg-result-background-selected' : 'bg-result-background'
        }`}
        onClick={() => onRun(item)}
    >
        <span className={`${isSelected ? 'text-result-title-selected' : 'text-result-title'} text-sm font-medium`}>
            {item.title}
        </span>
        {item.subtitle && (
            <span className="ml-2 text-xs text-result-subtitle">
                {item.subtitle}
            </span>
        )}
    </button>
)
