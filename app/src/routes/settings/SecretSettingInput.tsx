import { useState, type FormEvent } from 'react'
import { saveSecretSetting } from '@/services/plugins/secretSettings'
import type { StoredSetting } from '@/stores/ExtensionSettingsStore'
import { fieldClassName, TitleLayout } from './SettingInput'

const buttonClassName = 'shrink-0 h-10 px-3 text-sm rounded-md border border-[var(--control-border)] bg-[var(--control-background)] text-[var(--foreground-color)] hover:bg-[var(--surface-hover)] disabled:opacity-50'

/** A secret is written, never shown back: it is saved on demand and replaced as a whole */
export const SecretSettingInput = ({ extensionName, setting }: {
  extensionName: string
  setting: StoredSetting
}) => {
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const isSaved = Boolean(setting.value)

  const save = async (value: string) => {
    setError('')
    try {
      await saveSecretSetting(extensionName, setting, value)
      setDraft('')
    } catch (error) {
      setError(String(error))
    }
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (draft) void save(draft)
  }

  return (
    <TitleLayout setting={setting}>
      <form className="flex gap-2" onSubmit={onSubmit}>
        <input
          id={setting.id}
          type="password"
          autoComplete="off"
          value={draft}
          placeholder={isSaved ? 'Saved. Type to replace it' : 'Not set'}
          onChange={e => setDraft(e.target.value)}
          className={fieldClassName}
        />
        <button type="submit" disabled={!draft} className={buttonClassName}>Save</button>
        {isSaved && (
          <button type="button" className={buttonClassName} onClick={() => void save('')}>Remove</button>
        )}
      </form>
      {error && <p role="alert" className="mt-1 text-sm text-red-500">{error}</p>}
    </TitleLayout>
  )
}
