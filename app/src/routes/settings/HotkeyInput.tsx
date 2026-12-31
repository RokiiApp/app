import { useEffect, useState, type KeyboardEvent } from 'react'
import { WindowManager, type ShortcutStatus } from '@/services/WindowManager'
import type { StoredSetting } from '@/stores/ExtensionSettingsStore'
import { fieldClassName, TitleLayout } from './SettingInput'

const isASCII = (str: string) => /^[\p{ASCII}]+$/u.test(str)

const getHotkey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!event.ctrlKey && !event.altKey && !event.metaKey) {
        // Do not allow to set global shorcut without modifier keys
        // At least one of alt, super or ctrl is required
        return
    }

    const key = event.key

    // Ignore modifier keys
    const INVALID_KEYS = ['Control', 'Alt', 'Shift', '+']
    if (INVALID_KEYS.includes(key)) return
    if (!key || !isASCII(key)) return

    event.preventDefault()
    event.stopPropagation()

    const keys = []

    if (event.ctrlKey) keys.push('Control')
    if (event.altKey) keys.push('Alt')
    if (event.shiftKey) keys.push('Shift')
    if (event.metaKey) keys.push('Super')

    keys.push(key === ' ' ? 'Space' : key)

    return [...new Set(keys)].join('+')
}

export const HotkeyInput = ({ setting, onChange }: {
  setting: StoredSetting<string>
  onChange: (value: string) => void
}) => {
  const [status, setStatus] = useState<ShortcutStatus>(WindowManager.getShortcutStatus())

  useEffect(() => WindowManager.subscribeShortcutStatus(setStatus), [])

  return (
    <TitleLayout setting={setting}>
      <input
        type="text"
        readOnly
        id={setting.id}
        value={setting.value}
        onKeyDown={event => {
          const hotkey = getHotkey(event)
          if (hotkey) onChange(hotkey)
        }}
        className={fieldClassName}
      />
      <p className="mt-1 text-xs text-[var(--text-muted)]" role="status">
        {status.message}
      </p>
    </TitleLayout>
  )
}
