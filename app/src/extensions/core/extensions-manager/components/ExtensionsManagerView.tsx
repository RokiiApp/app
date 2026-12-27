import { AppContext } from '@rokii/api'
import { ListLayout, ResultsList } from '@rokii/ui'
import { useState } from 'react'
import { useExtensions } from '../hooks/useExtensions'
import { useExtensionItems } from '../hooks/useExtensionItems'
import { useExtensionSearch } from '../hooks/useExtensionSearch'
import { ExtensionInfo, ExtensionManagerItem } from '../types'
import { ExtensionResultItem } from './ExtensionResultItem'

type ExtensionsManagerViewProps = {
    context: AppContext
    getExtensions: () => Promise<ExtensionInfo[]>
}

export const ExtensionsManagerView = ({
    context,
    getExtensions
}: ExtensionsManagerViewProps) => {
    const [term, setTerm] = useState('')
    const extensions = useExtensions(getExtensions)
    const items = useExtensionItems(extensions)
    const filteredItems = useExtensionSearch(items, term)

    const runItem = (item: ExtensionManagerItem) => item.run()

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
                sidebar={(item) => {
                    if (!item) return null
                    const extension = extensions.find((entry) => entry.name === item.id)

                    return (
                        <div className="space-y-4">
                            <div>
                                <h2 className="text-lg font-semibold text-result-title">
                                    {item.title}
                                </h2>
                                {item.subtitle && (
                                    <p className="mt-1 text-sm text-result-subtitle">
                                        {item.subtitle}
                                    </p>
                                )}
                            </div>
                            {extension?.description && (
                                <p className="text-sm leading-6 text-result-subtitle">
                                    {extension.description}
                                </p>
                            )}
                            {extension && (
                                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
                                    <dt className="text-result-subtitle">Status</dt>
                                    <dd>{extension.isInstalled ? 'Installed' : 'Available'}</dd>
                                    <dt className="text-result-subtitle">Version</dt>
                                    <dd>{extension.isInstalled ? extension.installedVersion ?? extension.lastVersion : extension.lastVersion}</dd>
                                    {extension.updateAvailable && (
                                        <>
                                            <dt className="text-result-subtitle">Update</dt>
                                            <dd>Update available: {extension.lastVersion}</dd>
                                        </>
                                    )}
                                </dl>
                            )}
                            {extension && (
                                <button
                                    type="button"
                                    className="rounded-md border border-[var(--control-border)] bg-[var(--surface-muted)] px-3 py-2 text-sm font-medium text-[var(--foreground-color)] hover:bg-[var(--surface-hover)]"
                                    onClick={() => runItem(item)}
                                >
                                    {extension.updateAvailable
                                        ? 'Update'
                                        : extension.isInstalled
                                            ? 'Uninstall'
                                            : 'Install'}
                                </button>
                            )}
                        </div>
                    )
                }}
                onAutocomplete={(item) => setTerm(item.autocomplete)}
                onSelect={(item) => runItem(item)}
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
