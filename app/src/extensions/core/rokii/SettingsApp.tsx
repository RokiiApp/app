import { useState } from 'react'
import type { App } from '@rokii/api'
import ExtensionSettings from '@/main/components/Settings/ExtensionSettings'
import GeneralSettings from '@/main/components/Settings/GeneralSettings'
import { BackButton } from '@/main/components/BackButton'
import { RokiiLayout } from '@/main/components/RokiiLayout'
import { useExtensionSettings } from '@/stores/ExtensionSettingsStore'

const GeneralSectionName = 'General'

const SettingsTopBar = ({ section }: { section: string }) => (
    <header className='flex items-center gap-2 h-full'>
        <BackButton />
        <h1 className='text-input text-xl font-bold'>Settings</h1>
        <h2 className='text-input text-md font-light'>/ {section}</h2>
    </header>
)

const SettingsContainer = ({
    selectedSection,
    sections,
    setSection
}: {
    selectedSection: string
    sections: string[]
    setSection: (section: string) => void
}) => (
    <div className='h-full grid grid-cols-[180px_minmax(0,1fr)] gap-3'>
        <nav className="min-w-0">
            <ul className="list-none flex flex-col gap-2">
                {sections.map((item) => (
                    <li key={item}>
                        <button
                            className={`w-full rounded-md px-3 py-2 text-left text-sm transition-colors ${
                                selectedSection === item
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
            {selectedSection === GeneralSectionName
                ? <GeneralSettings />
                : <ExtensionSettings extensionName={selectedSection} />}
        </section>
    </div>
)

const Settings = () => {
    const settings = useExtensionSettings(state => state.settings)
    const [section, setSection] = useState<string>(GeneralSectionName)
    const sections = [GeneralSectionName, ...Object.keys(settings)]

    return (
        <RokiiLayout
            TopBar={<SettingsTopBar section={section} />}
            ContentContainer={
                <SettingsContainer
                    selectedSection={section}
                    sections={sections}
                    setSection={setSection}
                />
            }
        />
    )
}

export const SettingsApp: App = {
    id: 'Settings',
    render: () => <Settings />
}
