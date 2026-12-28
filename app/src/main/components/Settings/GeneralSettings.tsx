import { StoredSetting } from '@/stores/ExtensionSettingsStore'
import Hotkey from './input-components/Hotkey'
import { InputComponentFabric } from './input-components/InputComponentFabric'
import { useRokiiSettings } from '@/stores/rokii-settings'
import { useShallow } from 'zustand/react/shallow'
import type { RokiiSettingsSchema } from '@/stores/rokii-settings/RokiiSettingsSchema'

function isRokiiSetting(settingName: string, settings: RokiiSettingsSchema): settingName is keyof RokiiSettingsSchema {
    return settingName in settings
}

function GeneralSettings() {
    const setSetting = useRokiiSettings(s => s.setSetting)
    const generalSettings = useRokiiSettings(useShallow(s => s.getAllSettings()))

    return (
        <div className="overflow-y-auto h-full px-2 flex flex-col gap-3">
            {
                Object.entries(generalSettings).map(([id, setting]) => {
                    if (!isRokiiSetting(id, generalSettings)) return null

                    if (setting.id === 'rokii.hotkey') {
                        return <Hotkey
                            key={id}
                            setting={setting as StoredSetting<string>}
                            onChange={(value) => setSetting(id, { ...setting, value })}
                        />
                    }

                    return <InputComponentFabric
                        key={id} setting={setting}
                        onChange={(value) => {
                            if (typeof value !== "string" && typeof value !== "boolean") return
                            setSetting(id, { ...setting, value })
                        }}
                    />

                })
            }

        </div>
    )
}

export default GeneralSettings
