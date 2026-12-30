import { appDataDir, join } from '@tauri-apps/api/path'

export const ROKII_PATH = await appDataDir()
export const PLUGINS_PATH = await join(ROKII_PATH, 'plugins')
