import { ScriptItem } from "@rokii/api"
import { getVersion } from '@tauri-apps/api/app'
import { writeText } from '@tauri-apps/plugin-clipboard-manager'

const appVersion = await getVersion()

export const version = new ScriptItem({
    title: 'Rokii Version',
    subtitle: appVersion,
    run: (e) => {
        e.preventDefault()
        writeText(appVersion)
    },
    keyword: ['version', 'copy', 'clipboard']
})
