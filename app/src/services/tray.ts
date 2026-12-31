import { getVersion } from '@tauri-apps/api/app'
import { invoke } from '@tauri-apps/api/core'
import { Menu, MenuItem } from '@tauri-apps/api/menu'
import { TrayIcon } from '@tauri-apps/api/tray'
import { exit } from '@tauri-apps/plugin-process'
import { open } from '@tauri-apps/plugin-shell'
import { WindowManager } from './WindowManager'

const createMenu = async (developerMode: boolean) => Menu.new({
  items: await Promise.all([
    { text: 'Toggle', action: () => void WindowManager.toggle() },
    { text: 'About', action: () => void open('https://github.com/RokiiApp') },
    ...developerMode ? [{ text: 'Open DevTools', action: () => void invoke('open_devtools') }] : [],
    { text: `Version: ${await getVersion()}` },
    { text: 'Quit', action: () => void exit() }
  ].map(item => MenuItem.new(item)))
})

let queue: Promise<unknown> = Promise.resolve()

/**
 * Creates the tray icon, or updates its menu. The icon is a native resource
 * which is never recreated, so calls run one after another.
 */
export const showTray = (developerMode: boolean) => {
  queue = queue.then(async () => {
    const menu = await createMenu(developerMode)
    const tray = await TrayIcon.getById('rokii')

    if (tray) await tray.setMenu(menu)
    else await TrayIcon.new({ id: 'rokii', icon: './icons/icon.png', menu })
  }).catch(error => console.error('Failed to show the tray icon', error))
}
