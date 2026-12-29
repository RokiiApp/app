/**
 * Bun host: the single Bun process that owns all external plugin workers.
 *
 * Rust talks to it with one JSON message per line over stdin/stdout. It starts and
 * stops one worker thread per plugin and passes messages between Rokii and them.
 * It runs no plugin code itself.
 *
 * It is shipped as a Tauri resource and run by Bun, not bundled with the webview.
 * Messages are described in messages.ts, the whole runtime in docs/PLUGIN_RUNTIME.md.
 */
import type { Command, Event, Exit, Reply, Request, Start } from './messages'

/** Starts every protocol line, so that other output on stdout is only logged. Same as in Rust. */
const MARKER = '\x1erokii:'
const START_TIMEOUT_MS = 10_000

type Plugin = {
  worker: Worker
  /** Ids of the commands which still need a reply */
  waiting: Set<string>
  /** Id of the `start` command, until the worker replies to it */
  startId?: string
  startTimeout: ReturnType<typeof setTimeout>
}

const plugins = new Map<string, Plugin>()

const write = (message: Request | Reply | Exit) =>
  process.stdout.write(`${MARKER}${JSON.stringify(message)}\n`)

/** Terminates a worker, failing the commands it has not replied to */
const stop = (pluginName: string, reason: string) => {
  const plugin = plugins.get(pluginName)
  if (!plugin) return

  plugins.delete(pluginName)
  clearTimeout(plugin.startTimeout)
  plugin.worker.terminate()
  for (const id of plugin.waiting) write({ type: 'reply', id, pluginName, error: reason })
}

const crash = (pluginName: string, plugin: Plugin, error: string) => {
  // Ignore workers which were already stopped or replaced
  if (plugins.get(pluginName) !== plugin) return

  const wasStarted = !plugin.startId
  console.error(`[${pluginName}] worker crashed: ${error}`)
  stop(pluginName, error)
  // A failed start is already reported by the reply to `start`
  if (wasStarted) write({ type: 'exit', pluginName, error })
}

const start = (command: Start) => {
  const { id, pluginName } = command
  // Starting a running plugin replaces it, so that reloads always run the new code
  stop(pluginName, 'Plugin worker replaced')

  const worker = new Worker(new URL('./plugin-worker.ts', import.meta.url).href, {
    smol: true,
    workerData: command
  } as WorkerOptions)

  const plugin: Plugin = {
    worker,
    waiting: new Set([id]),
    startId: id,
    startTimeout: setTimeout(() => crash(pluginName, plugin, 'Worker startup timeout'), START_TIMEOUT_MS)
  }
  plugins.set(pluginName, plugin)

  worker.onerror = (event: ErrorEvent) =>
    crash(pluginName, plugin, (event.error instanceof Error && event.error.stack) || event.message)
  // Emitted when the plugin exits its own thread, e.g. with process.exit()
  worker.addEventListener('close', () => crash(pluginName, plugin, 'Plugin worker exited'))

  worker.onmessage = ({ data }: MessageEvent<Request | Reply>) => {
    if (plugins.get(pluginName) !== plugin) return

    if (data.type === 'reply') {
      if (!plugin.waiting.delete(data.id)) return
      if (data.id === plugin.startId) {
        plugin.startId = undefined
        clearTimeout(plugin.startTimeout)
      }
    }

    // A worker cannot speak for another plugin
    write({ ...data, pluginName })
  }
}

const handle = (message: Command | Reply | Event) => {
  const { id, pluginName } = message
  if (message.type === 'start') return start(message)

  if (message.type === 'stop') {
    stop(pluginName, 'Plugin worker stopped')
    return write({ type: 'reply', id, pluginName })
  }

  const plugin = plugins.get(pluginName)

  // Answers to a worker's requests. A replaced worker ignores ids it does not know.
  if (message.type === 'reply' || message.type === 'event') return plugin?.worker.postMessage(message)

  if (!plugin || plugin.startId) {
    return write({ type: 'reply', id, pluginName, error: `Plugin worker unavailable: ${pluginName}` })
  }

  plugin.waiting.add(id)
  plugin.worker.postMessage(message)
}

process.stdin.setEncoding('utf8')
let buffer = ''
process.stdin.on('data', chunk => {
  buffer += chunk
  let index: number
  while ((index = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, index)
    buffer = buffer.slice(index + 1)
    if (!line) continue

    try {
      handle(JSON.parse(line))
    } catch (error) {
      console.error('Failed to handle message', line, error)
    }
  }
})
process.stdin.on('end', () => process.exit(0))
