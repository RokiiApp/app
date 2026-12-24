import { memo, useState } from 'react'
import ExtensionSettings from '../components/Settings/ExtensionSettings'
import { BackButton } from '../components/BackButton'
import { RokiiLayout } from '../components/RokiiLayout'
import { useExtensionSettings } from '@/stores/ExtensionSettingsStore'
import GeneralSettings from '../components/Settings/GeneralSettings'

const GeneralSectionName = "General"

const Settings = () => {
    const settings = useExtensionSettings(state => state.settings)
    const [section, setSection] = useState<string>(GeneralSectionName)

    const sections = [GeneralSectionName, ...Object.keys(settings)]

    return <RokiiLayout
        TopBar={<SettingsTopBar section={section} />}

        ContentContainer={
            <SettingsContainer
                selectedSection={section}
                sections={sections}
                setSection={setSection}
            />
        }
    />

}

const memoizedSettingsPage = memo(Settings)

export { memoizedSettingsPage as Settings }

const SettingsTopBar = ({ section }: { section: string }) => {
    return <header className='flex items-center gap-2 h-full'>
        <BackButton backLocation='/' />
        <h1 className='text-input text-xl font-bold'>Settings</h1>
        <h2 className='text-input text-md font-light'>/ {section}</h2>
    </header>
}

type SettingsContainerProps = {
    selectedSection: string,
    sections: string[],
    setSection: any
}

const SettingsContainer = ({ sections, setSection, selectedSection }: SettingsContainerProps) => {
    return <div className='h-full grid grid-cols-[180px_minmax(0,1fr)] gap-3'>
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
            {
                selectedSection === GeneralSectionName
                    ? <GeneralSettings />
                    : <ExtensionSettings extensionName={selectedSection} />
            }
        </section>
    </div>
}


