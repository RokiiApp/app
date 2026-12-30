/** Internal channel, worker side: the calls between the worker and its apps */
import type { CallWorker } from '../protocol'
import { sendRequest } from './requests'

export const callApp = (method: string, args: unknown[]) =>
  sendRequest({ channel: 'internal', type: 'callApp', method, args })

/** Runs one of the `methods` of the plugin, for one of its apps */
export const runWorkerMethod = async (plugin: any, { method, args }: CallWorker) => {
  if (!Object.hasOwn(plugin.methods ?? {}, method)) throw new Error(`Unknown worker method: ${method}`)
  return await plugin.methods[method](...args)
}
