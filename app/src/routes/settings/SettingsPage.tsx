import { useState } from 'react'
import { useHashLocation } from 'wouter/use-hash-location'
import { useExtensionSettings } from '@/stores/ExtensionSettingsStore'
import { ExtensionSettings } from './ExtensionSettings'
import { GeneralSettings } from './GeneralSettings'

const GENERAL = 'General'

export const SettingsPage = () => {
  const [, navigate] = useHashLocation()
  const extensionNames = Object.keys(useExtensionSettings(state => state.settings))
  const [section, setSection] = useState(GENERAL)

  return (
    <div className='h-full flex flex-col bg-background text-[var(--foreground-color)]' data-tauri-drag-region>
      <section className='h-14 shrink-0 px-3 flex items-center overflow-hidden border-b border-[var(--control-border)]' data-tauri-drag-region>
        <header className='flex items-center gap-2 h-full'>
          <button
            aria-label="Back"
            className="shrink-0 flex h-8 w-8 items-center justify-center rounded-full text-[var(--foreground-color)] bg-[var(--surface-muted)] border border-[var(--control-border)] hover:bg-[var(--surface-hover)]"
            onClick={() => navigate('/')}
          >
            <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="none">
              <path d="m14.5 5-7 7 7 7M8 12h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <h1 className='text-input text-xl font-bold'>Settings</h1>
          <h2 className='text-input text-md font-light'>/ {section}</h2>
        </header>
      </section>

      <div className='min-h-0 flex-1 p-2 overflow-hidden' data-tauri-drag-region>
        <div className='h-full grid grid-cols-[180px_minmax(0,1fr)] gap-3'>
          <nav className="min-w-0">
            <ul className="list-none flex flex-col gap-2">
              {[GENERAL, ...extensionNames].map((item) => (
                <li key={item}>
                  <button
                    className={`w-full rounded-md px-3 py-2 text-left text-sm transition-colors ${
                      section === item
                        ? 'bg-accent-background text-accent-text'
                        : 'text-[var(--foreground-color)] hover:bg-[var(--surface-hover)]'
                    }`}
                    onClick={() => setSection(item)}
                  >
                    {item}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <section className='overflow-auto h-full min-w-0 border-l border-[var(--control-border)] pl-3'>
            {section === GENERAL
              ? <GeneralSettings />
              : <ExtensionSettings extensionName={section} />}
          </section>
        </div>
      </div>
    </div>
  )
}
