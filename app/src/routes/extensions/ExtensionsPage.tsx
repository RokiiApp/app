import { ListItem, ListLayout, ResultsList } from '@rokii/ui'
import { useMemo, useState } from 'react'
import { useHashLocation } from 'wouter/use-hash-location'
import { API_VERSION } from '@rokii/api/manifest'
import { useInstallProgress } from '@/stores/InstallProgressStore'
import { toListItems } from './listItems'
import { usePlugins } from './usePlugins'

export const ExtensionsPage = () => {
    const [, navigate] = useHashLocation()
    const [term, setTerm] = useState('')
    const plugins = usePlugins()
    const progress = useInstallProgress((state) => state.progress)
    const items = useMemo(() => toListItems(plugins, progress), [plugins, progress])

    const search = term.trim().toLowerCase()
    const filteredItems = useMemo(() => !search ? items : items.filter(({ title, subtitle, group }) =>
        [title, subtitle, group].some(text => text.toLowerCase().includes(search))
    ), [items, search])

    return (
        <ListLayout
            searchText={term}
            onSearchTextChange={setTerm}
            onBack={() => navigate('/')}
        >
            <ResultsList
                items={filteredItems}
                getItemKey={(item) => item.id}
                getItemGroup={(item) => item.group}
                sidebar={(item) => {
                    if (!item) return null
                    const extension = plugins.find((entry) => entry.name === item.id)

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
                                    {' '}Your Rokii version uses API {API_VERSION}.
                                </p>
                            )}
                            {extension && (
                                <button
                                    type="button"
                                    disabled={!!item.status || (!extension.isSupported && !extension.isInstalled)}
                                    className="w-full rounded-md border border-[var(--control-border)] bg-[var(--surface-muted)] px-3 py-2 text-sm font-medium text-[var(--foreground-color)] hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                                    onClick={item.run}
                                    title={
                                        !extension.isSupported && !extension.isInstalled
                                            ? 'This extension is not compatible with this API version'
                                            : undefined
                                    }
                                >
                                    {item.status ?? (extension.updateAvailable
                                        ? 'Update'
                                        : extension.isInstalled
                                            ? 'Uninstall'
                                            : 'Install')}
                                </button>
                            )}
                        </div>
                    )
                }}
                onAutocomplete={(item) => setTerm(item.title)}
                onSelect={(item) => item.run()}
                itemContent={(item, _index, isSelected) => (
                    <ListItem
                        tagName="button"
                        isSelected={isSelected}
                        title={item.title}
                        subtitle={item.subtitle}
                        extension={item.status}
                        className="text-left cursor-pointer"
                        onClick={item.run}
                    />
                )}
            />
        </ListLayout>
    )
}
