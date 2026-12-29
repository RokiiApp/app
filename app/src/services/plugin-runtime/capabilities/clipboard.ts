import { writeText } from '@tauri-apps/plugin-clipboard-manager'
import type { DomainHandlers } from './types'

export const clipboardHandlers: DomainHandlers<'clipboard'> = {
  'clipboard.writeText': ([text]) => writeText(text)
}
