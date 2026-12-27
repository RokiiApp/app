import { ScriptItem } from '@rokii/api'
import { Settings } from '@/main/routes/settings'

export const openSettings = new ScriptItem({
    title: 'Open Settings',
    run: (e, navigation) => {
        // Avoid hiding the rokii window
        e.preventDefault()
        navigation.push(<Settings />)
    },
    keyword: ['RoKii Preferences', 'cfg', 'config', 'params']
})
