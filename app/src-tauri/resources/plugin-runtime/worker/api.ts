/** API channel, worker side: what `@rokii/api/worker` asks of Rokii */
import { sendRequest } from './requests'

const request = (method: string, args: unknown[], term?: string, onEvent?: (event: any) => void) =>
  sendRequest({ channel: 'api', type: 'request', method, args, term }, onEvent)

export const callCapability = (capability: string, args: unknown[], onEvent?: (event: any) => void) =>
  request(capability, args, undefined, onEvent)

export const secrets = (operation: string, args: string[]) => request(`secrets.${operation}`, args)

/** `term` is the search which the items belong to */
export const showResults = (items: unknown[], term: string) => request('results.show', [items], term)
export const removeResult = (id: string, term: string) => request('results.remove', [id], term)
