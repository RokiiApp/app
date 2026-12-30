/** Lifecycle channel, worker side: Rokii asks the plugin to search or run an item */
import type { Search, Select } from '../protocol'
import { removeResult, showResults } from './api'
import { log } from './context'

/** `onSelect` functions of the last search */
const callbacks = new Map<string, () => unknown>()

/** Functions cannot be sent: `onSelect` is kept here under an id */
const serializeItem = ({ onSelect, ...item }: any) => {
  const callbackId = onSelect ? crypto.randomUUID() : undefined
  if (callbackId) callbacks.set(callbackId, onSelect)
  return { ...item, id: item.id ?? item.title, callbackId }
}

export const startPlugin = (plugin: any) => {
  // Not awaited: it may run for as long as the worker lives
  Promise.resolve()
    .then(() => plugin.start?.())
    .catch(error => log('start failed', error))
}

export const search = async (plugin: any, { term }: Search) => {
  callbacks.clear()
  const results = {
    show: (items: unknown) => showResults([items].flat().map(serializeItem), term),
    remove: (id: string) => removeResult(id, term)
  }
  const items = await plugin.search?.(term, results)
  if (items) await results.show(items)
}

export const select = async ({ callbackId }: Select) => {
  const callback = callbacks.get(callbackId)
  if (!callback) throw new Error('Item callback unavailable')
  await callback()
}
