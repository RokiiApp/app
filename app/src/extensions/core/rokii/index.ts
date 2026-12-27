import type { ExtensionModule } from '@rokii/api'
import icon from '../icon.png'
import { items } from './items'
import { SettingsApp } from './SettingsApp'

const RokiiExtension: ExtensionModule = {
    name: 'Rokii',
    run: ({ ui }) => ui.displayItems(items),
    icon,
    apps: [SettingsApp]
}

export default RokiiExtension
