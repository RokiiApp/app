import { getVersion } from '@tauri-apps/api/app'
import { writeText } from '@tauri-apps/plugin-clipboard-manager'
import { exit, relaunch } from '@tauri-apps/plugin-process'
import type { Item } from '@/common/item'
import { showToast } from '@/services/toast'

const appVersion = await getVersion()

export const rokiiActions: Item[] = [
  {
    title: 'Open Settings',
    keywords: ['RoKii Preferences', 'cfg', 'config', 'params'],
    page: '/settings'
  },
  {
    title: 'Quit',
    subtitle: 'Quit from RoKii',
    keywords: ['quit', 'exit'],
    run: () => void exit()
  },
  {
    title: 'Reload',
    subtitle: 'Reload RoKii',
    keywords: ['reload', 'restart', 'relaunch'],
    run: () => void relaunch()
  },
  {
    title: 'Rokii Version',
    subtitle: appVersion,
    keywords: ['version', 'copy', 'clipboard'],
    run: event => {
      event.preventDefault()
      void writeText(appVersion)
      showToast({
        title: 'Copied to clipboard',
        message: `Rokii version ${appVersion} copied to clipboard`,
        type: 'success'
      })
    }
  }
]
