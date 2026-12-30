/** Internal channel: the apps and the worker of one plugin talk to each other. */
import type { Methods } from '@rokii/api/renderer'
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import type { CallApp } from '../../../src-tauri/resources/plugin-runtime/protocol'
import { respond } from './reply'

/** Functions exposed by the apps which are open now, by plugin */
const openApps = new Map<string, Set<Methods>>()

/** Makes the functions of an app callable by its worker, until the returned function is called */
export const openToWorker = (pluginName: string, methods: Methods) => {
  const apps = openApps.get(pluginName) ?? new Set()
  openApps.set(pluginName, apps.add(methods))
  return () => { apps.delete(methods) }
}

/** An app calls one of the `methods` of its worker */
export const callWorker = async (pluginName: string, method: string, args: unknown[]) =>
  await invoke<unknown>('plugin_worker_call', { message: { type: 'callWorker', pluginName, method, args } })

/** Calls a function exposed by an open app of the plugin */
const callApp = async ({ pluginName, method, args }: CallApp) => {
  for (const methods of openApps.get(pluginName) ?? []) {
    if (Object.hasOwn(methods, method)) return await methods[method]!(...args)
  }
  throw new Error(`No open app of "${pluginName}" exposes "${method}"`)
}

/** Runs the calls of workers to their apps */
export const listenToAppCalls = () =>
  listen<CallApp>('rokii:plugin-internal', ({ payload }) => {
    void respond(payload, () => callApp(payload))
  })
