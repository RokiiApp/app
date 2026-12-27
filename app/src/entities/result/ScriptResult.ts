import type { Navigation, ScriptItem } from '@rokii/api'
import { Result } from './Result'

/**
 * A Result that runs a script when selected
 * 
 */
export class ScriptResult extends Result {
    script: ScriptItem['run']
  
    constructor(action: ScriptItem, extensionName: string) {
      super(action, extensionName)
  
      this.script = action.run
    }
  
    async onSelect(e: Event | React.SyntheticEvent, _term: string, navigation: Navigation) {
      this.script(e, navigation)
  
      await super.onSelect(e, _term, navigation)
    }
}
