/** Internal channel: the apps and the worker of one plugin talk to each other. */
import type { Message } from './base'

/** An app calls one of the `methods` of its worker */
export type CallWorker = Message<'internal'> & { type: 'callWorker'; method: string; args: unknown[] }

/** A worker calls a function exposed by one of its open apps */
export type CallApp = Message<'internal'> & { type: 'callApp'; method: string; args: unknown[] }
