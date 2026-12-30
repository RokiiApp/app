/**
 * Every capability Rokii offers to plugins, as `<domain>.<name>`. Both this package
 * and the app are typed against it.
 *
 * To add one: list it here, add its functions in `../capabilities/<domain>.ts` and
 * its handler in the app, in `services/plugin-runtime/api/capabilities/<domain>.ts`.
 */
import type { CommandOutput, CommandResult, CommandSpawnOptions, ToastInput, TranscriptionEvent } from './types'

/** `Event` is what the capability sends while it runs, for streamed results */
type Capability<Args extends unknown[], Result = void, Event = never> = {
  args: Args
  result: Result
  event: Event
}

export type Protocol = {
  'apps.open': Capability<[appId: string, props?: Record<string, unknown>]>
  'apps.close': Capability<[]>
  'clipboard.writeText': Capability<[text: string]>
  'launcher.hide': Capability<[]>
  'launcher.setSearchTerm': Capability<[term: string]>
  'launcher.focusSearchBar': Capability<[]>
  'launcher.clearSearchBar': Capability<[]>
  'launcher.refresh': Capability<[]>
  'shell.run': Capability<[command: string, options: CommandSpawnOptions], CommandResult, CommandOutput>
  'stt.startTranscribing': Capability<[language?: string], string, TranscriptionEvent>
  'stt.endTranscribing': Capability<[], string>
  'system.openUrl': Capability<[url: string]>
  'system.revealPath': Capability<[path: string]>
  'toast.show': Capability<[toast: ToastInput]>
}

export type CapabilityName = keyof Protocol
