import { AppContext, ROKII_API_VERSION } from '@rokii/api'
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
                            {extension && (
                                <p className="text-base font-semibold tabular-nums text-result-title">
                                    {extension.isInstalled
                                        ? extension.installedVersion ?? extension.lastVersion
                                        : extension.lastVersion}
                                </p>
                            )}
                            {extension && (
                                <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-2 text-sm">
                                    <dt className="text-result-subtitle">Status</dt>
                                    <dd>
                                        {extension.isSupported
                                            ? extension.isInstalled ? 'Installed' : 'Available'
                                            : 'Not compatible'}
                                    </dd>
                                    {extension.updateAvailable && (
                                        <>
                                            <dt className="text-result-subtitle">Update</dt>
                                            <dd className="text-[var(--foreground-color)]">
                                                {extension.lastVersion} available
                                            </dd>
                                        </>
                                    )}
                                </dl>
                            )}
                            {extension && !extension.isSupported && (
                                <p className="border-t border-[var(--control-border)] pt-3 text-sm leading-5 text-result-subtitle">
                                    This extension requires API {extension.minimumApiVersion ?? 'unknown'}.
                                    {' '}Your Rokii version uses API {ROKII_API_VERSION}.
                                </p>
                            )}
                            {extension && (
                                <button
                                    type="button"
                                    disabled={!extension.isSupported && !extension.isInstalled}
                                    className="w-full rounded-md border border-[var(--control-border)] bg-[var(--surface-muted)] px-3 py-2 text-sm font-medium text-[var(--foreground-color)] hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                                    onClick={() => runItem(item)}
                                    title={
                                        !extension.isSupported && !extension.isInstalled
                                            ? 'This extension is not compatible with this API version'
                                            : undefined
                                    }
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
