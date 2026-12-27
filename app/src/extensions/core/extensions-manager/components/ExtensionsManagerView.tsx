import { ExtensionContext, ScriptItem } from '@rokii/api'
import { ListLayout, ResultsList } from '@rokii/ui'
import { useState } from 'react'
import { useExtensions } from '../hooks/useExtensions'
import { useExtensionItems } from '../hooks/useExtensionItems'
import { useExtensionSearch } from '../hooks/useExtensionSearch'
import { ExtensionInfo } from '../types'
import { ExtensionResultItem } from './ExtensionResultItem'

type ExtensionsManagerViewProps = {
    context: ExtensionContext
    getExtensions: () => Promise<ExtensionInfo[]>
}

export const ExtensionsManagerView = ({
    context,
    getExtensions
}: ExtensionsManagerViewProps) => {
    const [term, setTerm] = useState(() => context.term)
    const extensions = useExtensions(getExtensions)
    const items = useExtensionItems(extensions)
    const filteredItems = useExtensionSearch(items, term)

    const runItem = (item: ScriptItem, event: Parameters<ScriptItem['run']>[0]) => {
        void item.run(event, context.navigation)
    }

    return (
        <ListLayout
            searchText={term}
            onSearchTextChange={setTerm}
            onBack={context.navigation.pop}
        >
            <ResultsList
                items={filteredItems}
                getItemKey={(item) => item.id}
                getItemGroup={(item) => item.group}
                onAutocomplete={(item) => setTerm(item.autocomplete)}
                onSelect={(item, _index, event) => {
                    if (item instanceof ScriptItem) {
                        runItem(item, event)
                    }
                }}
                itemContent={(item, _index, isSelected) => (
                    <ExtensionResultItem
                        item={item}
                        isSelected={isSelected}
                        onRun={runItem}
                    />
                )}
            />
        </ListLayout>
    )
}
