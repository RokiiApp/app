import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Setting } from '@rokii/api/manifest'

type PluginName = string
type PluginSettingId = string

export type StoredPluginSettings = Record<PluginSettingId, StoredSetting>
type Settings = Record<PluginName, StoredPluginSettings>

export type StoredSetting<T = unknown> = {
    id: PluginSettingId
    label: string
    description?: string
    value: T
    options?: { value: string, label: string }[]
    /** The value is in the OS keyring: `value` is when it was saved, or 0 */
    secret?: boolean
}

export interface SettingsStore {
    /**
     * Store all settings
     */
    settings: Settings

    addSetting: (pluginName: string, setting: StoredSetting) => void
    addSettings: (pluginName: string, settings: StoredPluginSettings) => void
    getAllFromPlugin: (pluginName: PluginName) => StoredPluginSettings
    deleteAllFromPlugin: (pluginName: PluginName) => void
}

export const usePluginSettings = create<SettingsStore>()(
    persist(
        (set, get) => ({
            settings: {},

            addSetting: (pluginName: string, incomingSetting) => {
                set(({ settings }) => {
                    const newSettings = {
                        ...settings,
                        [pluginName]: {
                            ...settings[pluginName],
                            [incomingSetting.id]: incomingSetting
                        }
                    }

                    return { settings: newSettings }
                })
            },

            addSettings: (pluginName, incomingSettings) => {
                set(({ settings }) => {
                    const settingsAreEmpty = Object.keys(incomingSettings).length === 0
                    if (settingsAreEmpty) {
                        const newSettings = { ...settings }
                        delete newSettings[pluginName]
                        return { settings: newSettings }
                    }

                    const newSettings = {
                        ...settings,
                        [pluginName]: incomingSettings
                    }

                    return { settings: newSettings }
                })
            },

            getAllFromPlugin: (pluginName) => {
                const settings = get().settings

                return settings[pluginName] || {}
            },

            deleteAllFromPlugin: (pluginName) => {
                set(({ settings }) => {
                    const newSettings = { ...settings }
                    delete newSettings[pluginName]
                    return { settings: newSettings }
                })
            }
        }),

        { name: "plugin-settings" }
    )
)

/**
 * Merges saved plugin settings with the manifest defaults.
 * Returns a complete map containing every declared setting.
 */
export const consolidateSettings = (
    definitions: Record<string, Setting>,
    savedSettings: StoredPluginSettings
): StoredPluginSettings =>
    Object.fromEntries(Object.values(definitions).map(({ id, label, description, options, defaultValue, secret }) => {
        const savedValue = savedSettings[id]?.value

        // Anything but the time it was saved is dropped, never keeping a secret here
        if (secret) return [id, { id, label, description, secret, value: typeof savedValue === 'number' ? savedValue : 0 }]

        return [id, { id, label, description, options, value: savedValue !== undefined ? savedValue : defaultValue }]
    }))

/** Plain `{ settingId: value }` map. Secret settings hold their marker, see `StoredSetting` */
export const settingValues = (settings: StoredPluginSettings): Record<string, unknown> =>
    Object.fromEntries(Object.values(settings).map(setting => [setting.id, setting.value]))

/** The settings which apps can read: the secret ones are only for the worker */
export const publicSettingValues = (settings: StoredPluginSettings) =>
    settingValues(Object.fromEntries(Object.entries(settings).filter(([, setting]) => !setting.secret)))
