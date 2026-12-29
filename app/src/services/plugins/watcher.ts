import { watchImmediate, type WatchEvent } from '@tauri-apps/plugin-fs'
import { PLUGINS_PATH } from '@/common/paths'

/** Time without changes before notifying, as installs and builds write many files */
const DEBOUNCE_MS = 500

const toEntryName = (path: string) => path
  .replace(/\\/g, '/')
  .replace(PLUGINS_PATH.replace(/\\/g, '/').replace(/\/$/, ''), '')
  .replace(/^\/+/, '')
  .split('/')[0]

/** Calls `onChange` with the name of each entry of the plugins folder which changed */
export const watchPluginsFolder = async (onChange: (entryName: string) => void) => {
  const timers = new Map<string, ReturnType<typeof setTimeout>>()

  const onEvent = ({ type, paths }: WatchEvent) => {
    // Reading a plugin is not a change
    if (typeof type === 'object' && 'access' in type) return

    for (const name of paths.map(toEntryName)) {
      if (!name) continue
      clearTimeout(timers.get(name))
      timers.set(name, setTimeout(() => {
        timers.delete(name)
        onChange(name)
      }, DEBOUNCE_MS))
    }
  }

  await watchImmediate(PLUGINS_PATH, onEvent, { recursive: true })
  console.log('[PluginsWatcher] - Started')
}
