import { Result } from './result/Result'
import { ScriptResult } from './result/ScriptResult'
import { AppResult } from './result/AppResult'
import { InfoResult } from './result/InfoResult'
import { isAppItem, isScriptItem, Item } from '@rokii/api'

/**
 * This class is responsible for creating the correct result based on the item
 * provided by the extension.
 */
export class ResultCreator {
    static create(action: Item, extensionName: string): Result {
      if (isScriptItem(action)) {
        return new ScriptResult(action, extensionName)
      }
  
      if (isAppItem(action)) {
        return new AppResult(action, extensionName)
      }
  
      return new InfoResult(action, extensionName)
    }
  }
