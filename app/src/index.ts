import { AppsIndexer } from '@/services/AppsIndexer'
import { AutoUpdater } from '@/services/AutoUpdater'
import { startPluginRuntime } from '@/services/plugin-runtime/start'
import { pluginRepository } from '@/services/plugins/repository'
import { startPluginUpdater } from '@/services/plugins/updater'

const startServices = async () => {
  await startPluginRuntime()
  await pluginRepository.init()
  startPluginUpdater()
  void AutoUpdater.tryUpdate()
}

console.log('[Rokii] - App started')
AppsIndexer.index().catch(error => console.error('Failed to index the apps', error))
void startServices()
void import('@/main')
