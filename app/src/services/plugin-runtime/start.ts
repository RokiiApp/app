import { listenToApiRequests } from './api'
import { listenToAppCalls } from './internal'
import { listenToWorkerExits } from './lifecycle'

let started: Promise<unknown> | undefined

/** Listens to the three channels. Must be done before any plugin is loaded. */
export const startPluginRuntime = () =>
  started ??= Promise.all([listenToWorkerExits(), listenToAppCalls(), listenToApiRequests()])
