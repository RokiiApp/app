import type { CapabilityName, Protocol } from '@rokii/api/renderer'

export type CallContext<C extends CapabilityName = CapabilityName> = {
  pluginName: string
  /** Sends an event to the plugin while the capability runs */
  emit: (event: Protocol[C]['event']) => void
}

/** What Rokii does for each capability, whether a worker or an app uses it */
export type CapabilityHandlers = {
  [C in CapabilityName]: (args: Protocol[C]['args'], context: CallContext<C>) => Promise<Protocol[C]['result']>
}

/** The handlers of one domain */
export type DomainHandlers<D extends string> = Pick<CapabilityHandlers, Extract<CapabilityName, `${D}.${string}`>>
