/**
 * The contract between this package and Rokii. Plugins never use it directly:
 * Rokii provides a `__rokiiBridge` object to each worker and to each app bundle.
 */
import type { CapabilityName, Protocol } from './protocol'
import type { Methods } from './types'

type BaseBridge = {
  /** Uses a capability of Rokii */
  call: <C extends CapabilityName>(
    capability: C,
    args: Protocol[C]['args'],
    onEvent?: (event: Protocol[C]['event']) => void
  ) => Promise<Protocol[C]['result']>
  getSettings: () => Record<string, unknown>
}

export type WorkerBridge = BaseBridge & {
  environment: 'worker'
  callApp: (method: string, args: unknown[]) => Promise<unknown>
  secrets: (operation: 'get' | 'set' | 'delete', args: string[]) => Promise<unknown>
}

export type RendererBridge = BaseBridge & {
  environment: 'renderer'
  callWorker: (method: string, args: unknown[]) => Promise<unknown>
  expose: (methods: Methods) => () => void
}

declare const __rokiiBridge: WorkerBridge | RendererBridge | undefined

export const getBridge = () => {
  if (typeof __rokiiBridge === 'undefined') {
    throw new Error('@rokii/api only works inside Rokii')
  }
  return __rokiiBridge
}

export const getBridgeFor = <E extends 'worker' | 'renderer'>(environment: E) => {
  const bridge = getBridge()
  if (bridge.environment !== environment) {
    throw new Error(`This function of @rokii/api/${environment} cannot be used in a ${bridge.environment}`)
  }
  return bridge as Extract<WorkerBridge | RendererBridge, { environment: E }>
}
