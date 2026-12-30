/** API channel: a plugin uses what Rokii offers. */
import type { Message } from './base'

/** A worker asks for something. Gets a `reply`, maybe after some `event`s */
export type ApiRequest = Message<'api'> & {
  type: 'request'
  method: string
  args: unknown[]
  /** Search term, for requests about the results of a search */
  term?: string
}

/** Partial answer to a request, such as the output of a command */
export type ApiEvent = Message<'api'> & { type: 'event'; event: unknown }
