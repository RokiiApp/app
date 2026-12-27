import { AppItem } from '@rokii/api'
import { SettingsApp } from '../SettingsApp'

export const openSettings = new AppItem({
    title: 'Open Settings',
    appName: SettingsApp.id,
    keyword: ['RoKii Preferences', 'cfg', 'config', 'params']
})
