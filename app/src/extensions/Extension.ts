import { ensureIcon } from '@/entities/Icon';
import { StoredExtensionSettings } from '@/stores/ExtensionSettingsStore';
import { ROKII_API_VERSION, ExtensionModule } from '@rokii/api'
import { isApiVersionSupported } from '@/utils/extensions/apiCompatibility'

/**
 * The native Extension class extends the ExtensionModule interface and provides a class-based implementation of the interface.
 * This is used as a bridge between the extension module and the Rokii application.
 * 
 * We use this class to ensure that the extension module is valid and to provide a
 * consistent interface for the Rokii application to interact with the extension.
 * 
 * The class also provides a method to initialize the extension with the user settings.
 * 
 */
export class Extension implements ExtensionModule {
  icon;
  name;
  minimumApiVersion: string;
  run;
  settings;
  initialize;
  initializeAsync;
  onMessage;
  apps;

  constructor(module: unknown) {
    // TODO - check if the module is a valid extension (use ZOD?)

    if (!this.isValidExtension(module)) {
      throw new Error('Invalid extension module')
    }

    const minimumApiVersion = module.minimumApiVersion
    if (!isApiVersionSupported(ROKII_API_VERSION, minimumApiVersion)) {
      throw new Error(
        `Unsupported extension: ${module.name} requires API ${minimumApiVersion}`
      )
    }

    this.icon = ensureIcon(module.icon)
    this.name = module.name
    this.minimumApiVersion = module.minimumApiVersion
    this.run = module.run
    this.settings = module.settings
    this.initialize = module.initialize
    this.initializeAsync = module.initializeAsync
    this.onMessage = module.onMessage
    this.apps = module.apps
  }

  getApp(name: string) {
    return this.apps?.find(app => app.id === name)
  }

  init(savedSettings: StoredExtensionSettings = {}): StoredExtensionSettings {
    const userSettings = this.consolidateSettings(savedSettings)
    // Foreground plugin initialization
    if (this.initialize) {
      console.log('Initialize sync extension', this.name)

      try {
        this.initialize(userSettings)
      } catch (e) {
        console.error(`Failed to initialize extension: ${this.name}`, e)
      }
    }

    // Background plugin initialization
    if (this.initializeAsync) {
      console.log(`[initializeAsync:${this.name}] - Calling initializeAsync function`)

      const asyncCallback = (data: unknown) => {
        if (this.onMessage) {
          console.log(`[initializeAsync:${this.name}] - Calling onMessage function`)
          this.onMessage(data)
        }
      }

      this.initializeAsync(asyncCallback, userSettings)
    }

    return userSettings
  }

  private isValidExtension(module: unknown): module is ExtensionModule {
    if (!module) return false
    if (typeof module !== 'object') return false

    const hasIcon = 'icon' in module && typeof module.icon === 'string'
    const hasName = 'name' in module && typeof module.name === 'string'
    const hasRunFunction = 'run' in module && typeof module.run === 'function'
    const hasMinimumApiVersion = 'minimumApiVersion' in module
      && typeof module.minimumApiVersion === 'string'
    
    return hasIcon && hasName && hasRunFunction && hasMinimumApiVersion
  }

  /**
   * This function merges the saved settings with the default settings.
   * Must return an entire object with all the settings, including the ones that are not saved.
   * This is to ensure that the settings are always consistent and up to date.
   */
  private consolidateSettings(savedSettings: StoredExtensionSettings): StoredExtensionSettings {
    const userSettings: StoredExtensionSettings = {}

    if (!this.settings) return userSettings;

    // TODO - Use zod to validate the settings
    for (const settingInfo of Object.values(this.settings)) {
      const { id, defaultValue, description, label, options  } = settingInfo

      const savedValue = savedSettings[id]?.value

      const value = savedValue !== undefined ? savedValue : defaultValue

      userSettings[id] = { id, value, description, label, options }
    }

    return userSettings
  }
}
