/** What the worker was started with, and its connection to the host */
import { parentPort, workerData } from 'node:worker_threads'
import type { Start } from '../protocol'

export const { id: startId, pluginName, modulePath, settings } = workerData as Start
export const port = parentPort!

// Anything on stdout is only logged by Rokii, but stderr keeps lines whole and tagged
const logError = console.error.bind(console)
export const log = (...args: unknown[]) => logError(`[${pluginName}]`, ...args)
