import { getPlugins } from './catalog'
import { updatePlugin } from './store'

const UPDATE_INTERVAL_MS = 12 * 60 * 60 * 1000

const updatePlugins = async () => {
  const outdated = (await getPlugins()).filter(plugin => plugin.updateAvailable)
  await Promise.all(outdated.map(plugin => updatePlugin(plugin.name)))

  console.log(outdated.length > 0 ? `${outdated.length} plugins have been updated` : 'All plugins are up to date')
}

/** Updates the installed plugins now and every 12 hours */
export const startPluginUpdater = () => {
  const update = () => void updatePlugins().catch(error => console.error('Plugins autoupdate failed', error))

  update()
  setInterval(update, UPDATE_INTERVAL_MS)
}
