import { focusSearchBar, setSearchTerm } from '@rokii/ui'
import { Loader2, Mic, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { SpeechToText } from '@/services/SpeechToText'
import { showToast } from '@/services/toast'
import { useInputStore } from '@/stores/InputStore'

const OWNER = 'rokii'

/** The model punctuates sentences, which would keep a search from matching */
const toSearchTerm = (text: string) => text.replace(/[.。]+$/, '')

type Status = 'idle' | 'starting' | 'listening'

/** Writes what is said in the search bar, until clicked again */
export const MicButton = () => {
  const [status, setStatus] = useState<Status>('idle')
  const [progress, setProgress] = useState<number>()
  /** The last term written from speech: any other one means the user took over */
  const written = useRef<string | null>(null)

  const stop = () => void SpeechToText.end(OWNER).catch(console.error)

  const start = async () => {
    setStatus('starting')
    written.current = useInputStore.getState().term

    const write = (text: string) => {
      if (written.current === null) return
      written.current = toSearchTerm(text)
      setSearchTerm(written.current)
    }

    try {
      const text = await SpeechToText.start(OWNER, undefined, event => {
        if (event.type === 'downloading') setProgress(event.progress)
        if (event.type === 'listening') setStatus('listening')
        if (event.type === 'text') write(event.text)
      })
      if (text) write(text)
    } catch (error) {
      console.error('Speech to text failed', error)
      void showToast({ type: 'error', title: 'Speech to text', message: String(error) })
    } finally {
      written.current = null
      setStatus('idle')
      setProgress(undefined)
    }
  }

  useEffect(() => useInputStore.subscribe(({ term }) => {
    // Typing or Escape: speech must not overwrite it
    if (written.current !== null && term !== written.current) {
      written.current = null
      stop()
    }
  }), [])

  useEffect(() => stop, [])

  const percent = status === 'starting' && progress !== undefined ? `${Math.round(progress * 100)}%` : undefined
  const label = status === 'idle' ? 'Dictate' : percent ? `Downloading speech model: ${percent}` : 'Stop dictating'
  const Icon = status === 'idle' ? Mic : status === 'starting' ? Loader2 : Square

  return (
    <>
      {percent && <span className="shrink-0 text-sm text-input-autocomplete">{percent}</span>}
      <button
        type="button"
        aria-label={label}
        aria-pressed={status !== 'idle'}
        title={label}
        className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--control-border)] ${status === 'listening' ? 'bg-red-600 text-white animate-pulse' : 'bg-[var(--surface-muted)] text-[var(--foreground-color)] hover:bg-[var(--surface-hover)]'}`}
        onClick={() => {
          if (status === 'idle') void start()
          else stop()
          focusSearchBar()
        }}
      >
        <Icon className={`h-4 w-4 ${status === 'starting' ? 'animate-spin' : ''}`} />
      </button>
    </>
  )
}
