type RokiiLayoutProps = {
    TopBar: React.ReactNode,
    ContentContainer: React.ReactNode,
}

export const RokiiLayout = ({ TopBar, ContentContainer }: RokiiLayoutProps) => {
    return <div className='h-full flex flex-col bg-background text-[var(--foreground-color)]' data-tauri-drag-region>
        <section className='h-14 shrink-0 px-3 flex items-center overflow-hidden border-b border-[var(--control-border)]' data-tauri-drag-region>
            {TopBar}
        </section>

        <div className='min-h-0 flex-1 p-2 overflow-hidden' data-tauri-drag-region>
            {ContentContainer}
        </div>
    </div>
}
