import { navigate } from "wouter/use-hash-location"
export const BackButton = ({ backLocation }: { backLocation: string }) => {
    return (
        <button
            aria-label="Back"
            className="shrink-0 flex h-8 w-8 items-center justify-center rounded-full text-[var(--foreground-color)] bg-[var(--surface-muted)] border border-[var(--control-border)] hover:bg-[var(--surface-hover)]"
            onClick={() => navigate(backLocation)}
        >
            <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="none">
                <path d="m14.5 5-7 7 7 7M8 12h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        </button>
    )
}
