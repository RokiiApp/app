import type { Remote } from './types'

/** An object whose every function is forwarded to `invoke` */
export const createRemote = <M>(invoke: (method: string, args: unknown[]) => Promise<unknown>) =>
  new Proxy({}, {
    get: (_target, method) => {
      // `then` must be missing, or awaiting the object would call it
      if (typeof method !== 'string' || method === 'then') return undefined
      return (...args: unknown[]) => invoke(method, args)
    }
  }) as Remote<M>
