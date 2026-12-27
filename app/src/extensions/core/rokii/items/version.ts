import { ScriptItem, showToast } from "@rokii/api"
import { getVersion } from '@tauri-apps/api/app'
import { writeText } from '@tauri-apps/plugin-clipboard-manager'

const appVersion = await getVersion()

export const version = new ScriptItem({
    title: 'Rokii Version',
    subtitle: appVersion,
    run: (e) => {
        e.preventDefault()
        writeText(appVersion)
        showToast({
            title: 'Copied to clipboard',
            message: `Rokii version ${appVersion} copied to clipboard`,
            type: 'success'
        })
    },
    keyword: ['version', 'copy', 'clipboard']
})
