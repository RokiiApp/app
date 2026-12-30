/**
 * Bun worker: the environment in which the worker bundle of one plugin runs.
 *
 * plugin-host.ts starts one per plugin. It imports the plugin's `dist/worker.js`
 * and calls its `start`, `search`, `methods` and `onSelect` functions.
 * Workers have no access to the webview or Tauri: the `__rokiiBridge` used by
 * `@rokii/api/worker` turns calls into `request` messages.
 *
 * Workers isolate plugins for stability, not security: plugins are fully trusted.
 *
 * This file connects the plugin to the three channels, each handled in `worker/`.
 *
 * Messages are described in protocol/, the whole runtime in docs/PLUGIN_RUNTIME.md.
 */
import { pathToFileURL } from 'node:url'
import type { Answer, WorkerCommand } from './protocol'
import { callCapability, secrets } from './worker/api'
import { log, modulePath, pluginName, port, settings, startId } from './worker/context'
import { callApp, runWorkerMethod } from './worker/internal'
import { search, select, startPlugin } from './worker/lifecycle'
import { receiveAnswer } from './worker/requests'

let plugin: any

Object.assign(console, { log, info: log, debug: log, warn: log, error: log })

// Read by `@rokii/api/worker`, so it must exist before the plugin is imported
Object.assign(globalThis, {
  __rokiiBridge: {
    environment: 'worker',
    call: callCapability,
    callApp,
    secrets,
    getSettings: () => settings
  }
})

/** Only `callWorker` returns something to Rokii */
const run = async (command: WorkerCommand) => {
  switch (command.type) {
    case 'search':
      return await search(plugin, command)
    case 'select':
      return await select(command)
    case 'callWorker':
      return await runWorkerMethod(plugin, command)
  }
}

const reply = (
  { channel, id }: Pick<WorkerCommand, 'id'> & { channel: WorkerCommand['channel'] },
  answer: { result?: unknown; error?: string }
) => port.postMessage({ channel, type: 'reply', id, pluginName, ...answer })

// Listens before the import, which may already use Rokii. Commands only arrive after it.
port.on('message', async (message: WorkerCommand | Answer) => {
  if (message.type === 'reply' || message.type === 'event') return receiveAnswer(message)

  try {
    reply(message, { result: await run(message) })
  } catch (error) {
    log(`${message.type} failed:`, error)
    reply(message, { error: error instanceof Error ? error.message : String(error) })
  }
})

plugin = (await import(modulePath.startsWith('file://') ? modulePath : pathToFileURL(modulePath).href)).default
if (!plugin || typeof plugin !== 'object') throw new Error('The worker must export definePlugin()')

reply({ channel: 'lifecycle', id: startId }, {})
startPlugin(plugin)
