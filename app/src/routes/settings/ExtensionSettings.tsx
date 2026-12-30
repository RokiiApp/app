import { useShallow } from 'zustand/react/shallow'
import { useExtensionSettings } from '@/stores/ExtensionSettingsStore'
import { SecretSettingInput } from './SecretSettingInput'
import { SettingInput } from './SettingInput'

export const ExtensionSettings = ({ extensionName }: { extensionName: string }) => {
  const settings = useExtensionSettings(useShallow(s => s.getAllFromExtension(extensionName)))
  const addSetting = useExtensionSettings(s => s.addSetting)

  return (
    <div className="overflow-y-auto h-full px-2 flex flex-col gap-3">
      {Object.entries(settings).map(([id, setting]) => setting.secret ? (
        <SecretSettingInput key={`${extensionName}-${id}`} extensionName={extensionName} setting={setting} />
      ) : (
        <SettingInput
          key={id}
          setting={setting}
          onChange={value => addSetting(extensionName, { ...setting, value })}
        />
      ))}
    </div>
  )
}
