import { useRokiiSettings, type RokiiSettings } from '@/stores/rokii-settings'
import { HotkeyInput } from './HotkeyInput'
import { SettingInput } from './SettingInput'

export const GeneralSettings = () => {
  const { setSetting, ...settings } = useRokiiSettings()

  return (
    <div className="overflow-y-auto h-full px-2 flex flex-col gap-3">
      <HotkeyInput
        setting={settings.hotkey}
        onChange={value => setSetting('hotkey', { ...settings.hotkey, value })}
      />
      {(Object.keys(settings) as (keyof RokiiSettings)[])
        .filter(name => name !== 'hotkey')
        .map(name => (
          <SettingInput
            key={name}
            setting={settings[name]}
            onChange={value => setSetting(name, { ...settings[name], value } as RokiiSettings[typeof name])}
          />
        ))}
    </div>
  )
}
