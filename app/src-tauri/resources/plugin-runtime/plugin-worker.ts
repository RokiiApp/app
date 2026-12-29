/**
 * Bun worker: the environment in which the worker bundle of one plugin runs.
 *
 * plugin-host.ts starts one per plugin. It imports the plugin's `dist/worker.js`
 * and calls its `start`, `search`, `methods` and `onSelect` functions.
 * Workers have no access to the webview or Tauri: the `__rokiiBridge` used by
 * `@rokii/api/worker` turns calls into `request` messages.
 *
 * Workers isolate plugins for stability, not security: plugins are fully trusted.
 *
 * Messages are described in messages.ts, the whole runtime in docs/PLUGIN_RUNTIME.md.
 */
import { pathToFileURL } from 'node:url'
import { workerData, parentPort } from 'node:worker_threads'
import type { Command, Event, Reply, Start } from './messages'

type PluginCommand = Exclude<Command, Start | { type: 'stop' }>

const { id: startId, pluginName, modulePath, settings } = workerData as Start
const port = parentPort!
/** Requests to Rokii which still need a reply */
const waiting = new Map<string, {
  resolve: (value: unknown) => void
  reject: (error: Error) => void
  onEvent?: (event: any) => void
}>()
/** `onSelect` functions of the last search */
const callbacks = new Map<string, () => unknown>()
let plugin: any

// Anything on stdout is only logged by Rokii, but stderr keeps lines whole and tagged
const logError = console.error.bind(console)
const log = (...args: unknown[]) => logError(`[${pluginName}]`, ...args)
Object.assign(console, { log, info: log, debug: log, warn: log, error: log })

/** Sends a request to Rokii. `term` marks the requests about the results of a search. */
const request = (
  method: string,
  args: unknown[],
  { term, onEvent }: { term?: string; onEvent?: (event: any) => void } = {}
): Promise<any> => {
  const id = crypto.randomUUID()
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject, onEvent })
    port.postMessage({ type: 'request', id, pluginName, method, args, term })
  })
}

// Read by `@rokii/api/worker`, so it must exist before the plugin is imported
Object.assign(globalThis, {
  __rokiiBridge: {
    environment: 'worker',
    call: (capability: string, args: unknown[], onEvent?: (event: any) => void) =>
      request(capability, args, { onEvent }),
    callApp: (method: string, args: unknown[]) => request('callApp', [method, args]),
    getSettings: () => settings
  }
})

/** Functions cannot be sent: `onSelect` is kept here under an id */
const serializeItem = ({ onSelect, ...item }: any) => {
  const callbackId = onSelect ? crypto.randomUUID() : undefined
  if (callbackId) callbacks.set(callbackId, onSelect)
  return { ...item, id: item.id ?? item.title, callbackId }
}

const search = async (term: string) => {
  callbacks.clear()
  const results = {
    show: (items: unknown) => request('results.show', [[items].flat().map(serializeItem)], { term }),
    remove: (id: string) => request('results.remove', [id], { term })
  }
  const items = await plugin.search?.(term, results)
  if (items) await results.show(items)
}

const run = async (command: PluginCommand) => {
  switch (command.type) {
    case 'search':
      return await search(command.term)
    case 'call':
      if (!Object.hasOwn(plugin.methods ?? {}, command.method)) throw new Error(`Unknown worker method: ${command.method}`)
      return await plugin.methods[command.method](...command.args)
    case 'select': {
      const callback = callbacks.get(command.callbackId)
      if (!callback) throw new Error('Item callback unavailable')
      return await callback()
    }
  }
}

const reply = (id: string, answer: { result?: unknown; error?: string }) =>
  port.postMessage({ type: 'reply', id, pluginName, ...answer })

// Listens before the import, which may already use Rokii. Commands only arrive after it.
port.on('message', async (message: PluginCommand | Reply | Event) => {
  if (message.type === 'event') return waiting.get(message.id)?.onEvent?.(message.event)

  if (message.type === 'reply') {
    const item = waiting.get(message.id)
    waiting.delete(message.id)
    return message.error ? item?.reject(new Error(message.error)) : item?.resolve(message.result)
  }

  try {
    // `onSelect` and `search` return nothing to Rokii
    const result = await run(message)
    reply(message.id, { result: message.type === 'call' ? result : undefined })
  } catch (error) {
    log(`${message.type} failed:`, error)
    reply(message.id, { error: error instanceof Error ? error.message : String(error) })
  }
})

plugin = (await import(modulePath.startsWith('file://') ? modulePath : pathToFileURL(modulePath).href)).default
if (!plugin || typeof plugin !== 'object') throw new Error('The worker must export definePlugin()')

reply(startId, {})

// Not awaited: it may run for as long as the worker lives
Promise.resolve()
  .then(() => plugin.start?.())
  .catch(error => log('start failed', error))
