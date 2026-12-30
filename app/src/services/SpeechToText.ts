/** Transcriptions of the microphone, run by Rust. At most one per owner. */
import type { TranscriptionEvent } from '@rokii/api/renderer'
import { Channel, invoke } from '@tauri-apps/api/core'

const sessions = new Map<string, { id: string, result: Promise<string> }>()

export const SpeechToText = {
  /** Resolves with the final text, once the session ends */
  start(owner: string, language: string | undefined, onEvent: (event: TranscriptionEvent) => void) {
    const id = crypto.randomUUID()
    const channel = new Channel<TranscriptionEvent>()
    channel.onmessage = onEvent

    const result = invoke<string>('stt_transcribe', {
      sessionId: id,
      language: language ?? navigator.language,
      onEvent: channel
    }).finally(() => {
      if (sessions.get(owner)?.id === id) sessions.delete(owner)
    })

    // Rust ends the previous one
    sessions.set(owner, { id, result })
    return result
  },

  async end(owner: string) {
    const session = sessions.get(owner)
    if (!session) return ''

    await invoke('stt_stop', { sessionId: session.id })
    return session.result
  }
}
