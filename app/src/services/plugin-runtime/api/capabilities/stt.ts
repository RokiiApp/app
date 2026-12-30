import { SpeechToText } from '@/services/SpeechToText'
import type { DomainHandlers } from './types'

export const sttHandlers: DomainHandlers<'stt'> = {
  'stt.startTranscribing': ([language], { pluginName, emit }) => SpeechToText.start(pluginName, language, emit),
  'stt.endTranscribing': (_args, { pluginName }) => SpeechToText.end(pluginName)
}
