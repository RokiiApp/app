import { useShallow } from 'zustand/react/shallow'
import { usePluginSettings } from '@/stores/PluginSettingsStore'
import { SecretSettingInput } from './SecretSettingInput'
import { SettingInput } from './SettingInput'

export const PluginSettings = ({ pluginName }: { pluginName: string }) => {
  const settings = usePluginSettings(useShallow(s => s.getAllFromPlugin(pluginName)))
  const addSetting = usePluginSettings(s => s.addSetting)

  return (
    <div className="overflow-y-auto h-full px-2 flex flex-col gap-3">
      {Object.entries(settings).map(([id, setting]) => setting.secret ? (
        <SecretSettingInput key={`${pluginName}-${id}`} pluginName={pluginName} setting={setting} />
      ) : (
        <SettingInput
          key={id}
          setting={setting}
          onChange={value => addSetting(pluginName, { ...setting, value })}
        />
      ))}
    </div>
  )
}
