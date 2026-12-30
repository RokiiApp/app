/** API channel: what plugins use of Rokii. Apps run `capabilities/` directly. */
import { listen } from '@tauri-apps/api/event'
import type { CapabilityName, ItemAction, ItemDetails } from '@rokii/api/worker'
import type { Item } from '@/common/item'
import { useGlobalResultsStore } from '@/stores/GlobalResultsStore'
import { useInputStore } from '@/stores/InputStore'
import type { ApiRequest } from '../../../../src-tauri/resources/plugin-runtime/protocol'
import { pluginLifecycle } from '../lifecycle'
import { respond, sendAnswer } from '../reply'
import { runCapability } from './capabilities'

/** An item sent by a worker: `onSelect` stays there, identified by `callbackId` */
type SerializedItem = Omit<ItemDetails, 'id'> & {
  id: string
  open?: Extract<ItemAction, { open: object }>['open']
  callbackId?: string
  keepOpen?: boolean
}

const toItem = (pluginName: string, { callbackId, keepOpen, ...item }: SerializedItem): Item => ({
  ...item,
  // Pages of Rokii are not part of the plugin API
  page: undefined,
  run: callbackId ? event => {
    // Must happen right away: Rokii hides once this returns
    if (keepOpen) event.preventDefault()
    pluginLifecycle.select(pluginName, callbackId).catch(error => {
      console.error(`[${pluginName}] onSelect failed`, error)
    })
  } : undefined
})

const run = async ({ channel, id, pluginName, method, args, term }: ApiRequest) => {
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
    default:
      return await runCapability(method as CapabilityName, args as never, {
        pluginName,
        emit: event => void sendAnswer({ channel, type: 'event', id, pluginName, event })
      })
  }
}

/** Does what workers ask of Rokii */
export const listenToApiRequests = () =>
  listen<ApiRequest>('rokii:plugin-api', ({ payload }) => {
    void respond(payload, () => run(payload))
  })
