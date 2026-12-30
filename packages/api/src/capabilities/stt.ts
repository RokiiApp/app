import { getBridge } from '../shared/bridge'
import type { TranscriptionOptions } from '../shared/types'

/** Speech to text, on the computer of the user: audio never leaves it */
export const stt = {
  /**
   * Record the microphone and transcribe it. Resolves with the final text once the
   * transcription ends: by `endTranscribing`, by hiding Rokii, or after two minutes.
   * Only one runs at a time: a new one ends the previous.
   */
  startTranscribing: ({ language, onText, onEvent }: TranscriptionOptions = {}) =>
    getBridge().call('stt.startTranscribing', [language], event => {
      onEvent?.(event)
      if (event.type === 'text') onText?.(event.text, event.committed)
    }),

  /** End your transcription, resolving with its final text ('' if there is none) */
  endTranscribing: () => getBridge().call('stt.endTranscribing', [])
}
