import { open } from '@tauri-apps/plugin-shell'
import type { DomainHandlers } from './types'

export const systemHandlers: DomainHandlers<'system'> = {
  'system.openUrl': ([url]) => open(url),
  'system.revealPath': ([path]) => open(path, 'explorer')
}
