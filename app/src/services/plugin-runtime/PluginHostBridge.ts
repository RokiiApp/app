import { listen, type UnlistenFn } from '@tauri-apps/api/event'
import type { CapabilityName, Item as PluginItem } from '@rokii/api/worker'
import type { Item } from '@/common/item'
import { useGlobalResultsStore } from '@/stores/GlobalResultsStore'
import { useInputStore } from '@/stores/InputStore'
import { PLUGIN_WORKER_EXIT_EVENT } from './events'
import { runCapability } from './capabilities'
import { PluginRuntime } from './PluginRuntime'
import { callApp } from './rendererBridge'
import type { Event, Exit, Reply, Request } from '../../../src-tauri/resources/plugin-runtime/messages'

/** An item sent by a worker: `onSelect` stays there, identified by `callbackId` */
type SerializedItem = Omit<PluginItem, 'onSelect' | 'id'> & { id: string; callbackId?: string }

const toItem = (pluginName: string, { callbackId, keepOpen, ...item }: SerializedItem): Item => ({
  ...item,
  // Pages of Rokii are not part of the plugin API
  page: undefined,
  // The plugin already searched
  alwaysShow: true,
  run: callbackId ? event => {
    // Must happen right away: Rokii hides once this returns
    if (keepOpen) event.preventDefault()
    PluginRuntime.select(pluginName, callbackId).catch(error => {
      console.error(`[${pluginName}] onSelect failed`, error)
    })
  } : undefined
})

const run = async ({ pluginName, method, args, term }: Request, emit: (event: unknown) => void) => {
  // Results of a term which is not current anymore are dropped
  const isStale = term !== useInputStore.getState().term
  const results = useGlobalResultsStore.getState()

  switch (method) {
    case 'results.show':
      if (!isStale) {
        const items = args[0] as SerializedItem[]
        results.addActions(items.map(item => toItem(pluginName, item)), pluginName)
      }
      return
    case 'results.remove':
      if (!isStale) results.removeAction(`${pluginName}-${args[0] as string}`)
      return
    case 'callApp':
      return await callApp(pluginName, args[0] as string, args[1] as unknown[])
    default:
      return await runCapability(method as CapabilityName, args as never, {
        pluginName,
        emit: emit as never
      })
  }
}

const answer = async (message: Reply | Event) => {
  try {
    await PluginRuntime.answer(message)
  } catch (error) {
    console.error(`[PluginHostBridge] Failed to answer ${message.pluginName}`, error)
  }
}

const execute = async (message: Request | Exit) => {
  if (message.type === 'exit') {
    window.dispatchEvent(new CustomEvent(PLUGIN_WORKER_EXIT_EVENT, {
      detail: { pluginName: message.pluginName }
    }))
    return
  }

  const { id, pluginName } = message

  try {
    const emit = (event: unknown) => void answer({ type: 'event', id, pluginName, event })
    await answer({ type: 'reply', id, pluginName, result: await run(message, emit) })
  } catch (error) {
    await answer({ type: 'reply', id, pluginName, error: error instanceof Error ? error.message : String(error) })
  }
}

let unlisten: UnlistenFn | undefined

const PluginHostBridge = {
  async start(): Promise<void> {
    if (unlisten) return
    unlisten = await listen<Request | Exit>('rokii:plugin-runtime', event => {
      void execute(event.payload)
    })
  },
  stop(): void {
    unlisten?.()
    unlisten = undefined
  }
}

Object.freeze(PluginHostBridge)

export { PluginHostBridge }
