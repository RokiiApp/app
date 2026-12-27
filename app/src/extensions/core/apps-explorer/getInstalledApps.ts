import type { AppEntry } from './types'
import { invoke } from '@tauri-apps/api/core'

export const getInstalledApps = async () => {
  const rawInstalledApps = await invoke<string>('get_installed_apps')

  const lines = rawInstalledApps.split('\n').map(line => line.trim()).filter(line => line.length > 0)

  // lines 0, 2, 4... contains app name
  // lines 1, 3, 5... contains app id

  const apps: Record<string, AppEntry> = {}

  const totalApps = Math.floor(lines.length / 2)

  const appEntries = await Promise.all(Array.from({ length: totalApps }, async (_, index) => {
    const i = index * 2
    const name = lines[i] as string
    const id = lines[i + 1] as string
    if (!name || !id) return undefined

    let icon: string | undefined
    try {
      icon = await invoke<string>('get_file_icon', { filePath: id }) || undefined
    } catch {
      icon = undefined
    }

    return { name, id, icon } satisfies AppEntry
  }))

  for (const app of appEntries) {
    if (app) apps[app.name] = app
  }

  return apps;
}
