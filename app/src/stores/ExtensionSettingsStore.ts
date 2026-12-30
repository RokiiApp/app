import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Setting } from '@rokii/api/manifest'

type ExtensionName = string
type ExtensionSettingId = string

export type StoredExtensionSettings = Record<ExtensionSettingId, StoredSetting>
type Settings = Record<ExtensionName, StoredExtensionSettings>

export type StoredSetting<T = unknown> = {
    id: ExtensionSettingId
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

    addSetting: (extensionName: string, setting: StoredSetting) => void
    addSettings: (extensionName: string, settings: StoredExtensionSettings) => void
    getAllFromExtension: (extensionName: ExtensionName) => StoredExtensionSettings
    deleteAllFromExtension: (extensionName: ExtensionName) => void
}

export const useExtensionSettings = create<SettingsStore>()(
    persist(
        (set, get) => ({
            settings: {},

            addSetting: (extensionName: string, incomingSetting) => {
                set(({ settings }) => {
                    const newSettings = {
                        ...settings,
                        [extensionName]: {
                            ...settings[extensionName],
                            [incomingSetting.id]: incomingSetting
                        }
                    }

                    return { settings: newSettings }
                })
            },

            addSettings: (extensionName, incomingSettings) => {
                set(({ settings }) => {
                    const settingsAreEmpty = Object.keys(incomingSettings).length === 0
                    if (settingsAreEmpty) {
                        const newSettings = { ...settings }
                        delete newSettings[extensionName]
                        return { settings: newSettings }
                    }

                    const newSettings = {
                        ...settings,
                        [extensionName]: incomingSettings
                    }

                    return { settings: newSettings }
                })
            },

            getAllFromExtension: (extensionName) => {
                const settings = get().settings

                return settings[extensionName] || {}
            },

            deleteAllFromExtension: (extensionName) => {
                set(({ settings }) => {
                    const newSettings = { ...settings }
                    delete newSettings[extensionName]
                    return { settings: newSettings }
                })
            }
        }),

        { name: "extension-settings" }
    )
)

/**
 * Merges saved extension settings with the manifest defaults.
 * Returns a complete map containing every declared setting.
 */
export const consolidateSettings = (
    definitions: Record<string, Setting>,
    savedSettings: StoredExtensionSettings
): StoredExtensionSettings =>
    Object.fromEntries(Object.values(definitions).map(({ id, label, description, options, defaultValue, secret }) => {
        const savedValue = savedSettings[id]?.value

        // Anything but the time it was saved is dropped, never keeping a secret here
        if (secret) return [id, { id, label, description, secret, value: typeof savedValue === 'number' ? savedValue : 0 }]

        return [id, { id, label, description, options, value: savedValue !== undefined ? savedValue : defaultValue }]
    }))

/** Plain `{ settingId: value }` map. Secret settings hold their marker, see `StoredSetting` */
export const settingValues = (settings: StoredExtensionSettings): Record<string, unknown> =>
    Object.fromEntries(Object.values(settings).map(setting => [setting.id, setting.value]))

/** The settings which apps can read: the secret ones are only for the worker */
export const publicSettingValues = (settings: StoredExtensionSettings) =>
    settingValues(Object.fromEntries(Object.entries(settings).filter(([, setting]) => !setting.secret)))
