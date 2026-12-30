/** Requests of the worker to Rokii, on any channel, and their answers */
import type { Answer, PluginRequest } from '../protocol'
import { pluginName, port } from './context'

/** A request before it gets its `id` and `pluginName` */
type NewRequest = PluginRequest extends infer R
  ? R extends PluginRequest ? Omit<R, 'id' | 'pluginName'> : never
  : never

const waiting = new Map<string, {
  resolve: (value: unknown) => void
  reject: (error: Error) => void
  onEvent?: (event: any) => void
}>()

export const sendRequest = (request: NewRequest, onEvent?: (event: any) => void): Promise<any> => {
  const id = crypto.randomUUID()
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject, onEvent })
    port.postMessage({ ...request, id, pluginName })
  })
}

export const receiveAnswer = (answer: Answer) => {
  const request = waiting.get(answer.id)
  if (answer.type === 'event') return request?.onEvent?.(answer.event)

  waiting.delete(answer.id)
  return answer.error ? request?.reject(new Error(answer.error)) : request?.resolve(answer.result)
}
