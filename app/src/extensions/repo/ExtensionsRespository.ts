import { TypedEventTarget } from 'typescript-event-target'

import { ensureRokiNeededFiles } from '@/services/plugins'
import { ExtensionsFolderWatcherSubscritor, extensionsFolderWatcher } from '@/services/ExtensionsFolderWatcher'

import { ExtensionsRepoEventTypes, ExtensionLoadedEvent, ExtensionRemovedEvent } from './Events'
import { Extension } from '../Extension'
import { getCoreExtensions, getExternalExtensions } from '@/utils/extensions'
import { ExtensionModuleImporter } from '@/services/ExtensionModuleImporter'
import { useExtensionSettings } from '@/stores/ExtensionSettingsStore'

export interface RepositoryEvents {
  [ExtensionsRepoEventTypes.LOADED]: ExtensionLoadedEvent
  [ExtensionsRepoEventTypes.REMOVED]: ExtensionRemovedEvent
}
/**
 * This class is a repository of all the extensions that are loaded in the application
 * It is responsible for loading the core and external extensions and keeping track of them
 * It also provides methods to add, remove and get extensions
 * Consumers can subscribe to the events that are dispatched by this class to be notified when an extension is added or removed
 */
class ExtensionsRepository extends TypedEventTarget<RepositoryEvents> implements ExtensionsFolderWatcherSubscritor {
  private extensions: Record<string, Extension> = {}

  // PUBLIC METHODS

  async init() {
    await ensureRokiNeededFiles()
    await this.initializePlugins()
    this.initializeExtensionsWatcher()
  }

  destroy() {
    for (let extensionName in this.extensions) {
      this.delete(extensionName)
    }
    this.stopExtensionsWatcher()
  }

  get(name: string) {
    return this.extensions[name]
  }

  getAll() {
    return this.extensions
  }

  // PRIVATE METHODS
  private initializeExtensionsWatcher() {
    extensionsFolderWatcher.subscribe(this)
  }

  private stopExtensionsWatcher() {
    extensionsFolderWatcher.unsubscribe(this)
  }

  async onExtensionAdded(extensionName: string) {
    // Wait 500ms to ensure the file is fully written
    await new Promise((resolve) => setTimeout(resolve, 500))

    console.log('[ExtensionsRepository] - New extension detected. Extension name: ', extensionName)

    const extension = await ExtensionModuleImporter.get(extensionName)
    if (extension === null) {
      console.log('[ExtensionsRepository] - Extension was invalid. Wont be added: ', extensionName)
      return
    }

    console.log('[ExtensionsRepository] - Extension imported sucesfully: ', extensionName)

    this.add(extension)
  }

  onExtensionRemoved(extensionName: string) {
    console.log('[ExtensionsRepository] - Extension removed: ', extensionName)

    this.delete(extensionName)
  }

  private async initializePlugins() {
    const [coreExtensions, externalExtensions] = await Promise.all([
      getCoreExtensions(),
      getExternalExtensions()
    ])

    await Promise.all([
      ...coreExtensions.map(extension => this.add(extension)),
      ...externalExtensions.map(extension => this.add(extension))
    ])
  }

  /**
   * Method used to add a new extension to the repository
   */
  private async add(ext: Extension) {
    await this.loadExtension(ext)
  }

  private delete(name: string) {
    delete this.extensions[name]
    useExtensionSettings.getState().deleteAllFromExtension(name)

    this.dispatchTypedEvent(ExtensionsRepoEventTypes.REMOVED, new ExtensionRemovedEvent(name))
  }

  private async loadExtension(extension: Extension) {
    this.extensions[extension.name] = extension

    const extensionSettingsStore = useExtensionSettings.getState()
    const savedSettings = extensionSettingsStore.getAllFromExtension(extension.name)

    try {
      const extensionSettings = extension.init(savedSettings)
      extensionSettingsStore.addSettings(extension.name, extensionSettings)
    } catch (error) {
      console.error(`Error initializing extension: ${extension.name}`, error)
    }

    this.dispatchTypedEvent(ExtensionsRepoEventTypes.LOADED, new ExtensionLoadedEvent(extension))
  }
}

const extensionsRepository = new ExtensionsRepository()

// We use a singleton pattern to ensure that there is only one instance of the repository
export { extensionsRepository }
