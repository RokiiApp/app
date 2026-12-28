import type { AppContext, ExtensionContext, Navigation } from '@rokii/api'
import { CHANNELS } from '@/common/constants/events'
import { send } from '@/common/ipc'
import { ZustandResultsStore } from '@/entities/ResultsStore'
import { useExtensionSettings } from '@/stores/ExtensionSettingsStore'
import { writeText } from '@tauri-apps/plugin-clipboard-manager'
import { WindowManager } from '@/services/WindowManager'
import { open } from '@tauri-apps/plugin-shell'

export class ExtensionContextProvider {
  extensionName: string
  resultsStore: ZustandResultsStore
  navigation: Navigation

  constructor(extensionName: string, resultsStore: ZustandResultsStore, navigation: Navigation) {
    this.extensionName = extensionName
    this.resultsStore = resultsStore
    this.navigation = navigation
  }

  public get(term: string): ExtensionContext {
    const extensionContext = this.createExtensionContext(term)

    return extensionContext
  }

  public getAppContext(term: string): AppContext {
    const { navigation, term: contextTerm, actions, settings } = this.createExtensionContext(term)

    return {
      navigation,
      term: contextTerm,
      actions,
      settings
    }
  }

  /**
     * The method that provides the API to the plugin
     * @param term The input value from the user
     */
  private createExtensionContext(term: string): ExtensionContext {
    const context: ExtensionContext = {
      term,

      navigation: this.navigation,

      ui: {
        displayItems: async (items) => {
          const actionsStore = this.resultsStore.getState()
          actionsStore.addActions(items, this.extensionName)
        },

        hideItem: async (id) => {
          const actionsStore = this.resultsStore.getState()
          const fullId = `${this.extensionName}-${id}`
          actionsStore.removeAction(fullId)
        },

        updateItem: async (id, item) => {
          const actionsStore = this.resultsStore.getState()
          const fullId = `${this.extensionName}-${id}`
          actionsStore.updateAction(fullId, item)
        }
      },

      actions: {
        showToast: async (toast) => {
          window.dispatchEvent(new CustomEvent(CHANNELS.ShowToast, { detail: toast }))
        },
        reveal: async (path) => {
          await open(path, 'explorer')
        },
        open: async (url) => {
          await open(url)
        },
        copyToClipboard: async (text) => {
          await writeText(text)
        },
        hideWindow: () => {
          return WindowManager.hide()
        },
        replaceTerm: async (term) => {
          send(CHANNELS.ShowTerm, term)
        },
        setSearchTerm: async (term) => {
          send(CHANNELS.ShowTerm, term)
        },
        focusSearchBar: async () => {
          send(CHANNELS.FocusInput)
        },
        clearSearchBar: async () => {
          send(CHANNELS.ClearInput)
        }
      },
      
      settings: this.getExtensionSettings()
    }

    return context
  }

  /**
   * Maps the settings from the store to the settings object that is provided to the plugin
   */
  private getExtensionSettings(): Record<string, unknown> {
    const savedSettings = useExtensionSettings.getState().getAllFromExtension(this.extensionName)
    const settingsResult: Record<string, unknown> = {}

    for (const setting of Object.values(savedSettings)) {
      settingsResult[setting.id] = setting.value
    }

    return settingsResult
  }
}
