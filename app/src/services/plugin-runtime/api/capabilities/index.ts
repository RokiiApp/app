import type { CapabilityName, Protocol } from '@rokii/api/renderer'
import { appsHandlers } from './apps'
import { clipboardHandlers } from './clipboard'
import { launcherHandlers } from './launcher'
import { shellHandlers } from './shell'
import { sttHandlers } from './stt'
import { systemHandlers } from './system'
import { toastHandlers } from './toast'
import type { CallContext, CapabilityHandlers } from './types'

// Typed as complete: a capability without a handler does not compile
const handlers: CapabilityHandlers = {
  ...appsHandlers,
  ...clipboardHandlers,
  ...launcherHandlers,
  ...shellHandlers,
  ...sttHandlers,
  ...systemHandlers,
  ...toastHandlers
}

export const runCapability = <C extends CapabilityName>(
  capability: C,
  args: Protocol[C]['args'],
  context: CallContext<C>
): Promise<Protocol[C]['result']> => {
  if (!Object.hasOwn(handlers, capability)) throw new Error(`Unknown capability: ${capability}`)
  return (handlers[capability] as CapabilityHandlers[C])(args as never, context as never) as Promise<Protocol[C]['result']>
}
