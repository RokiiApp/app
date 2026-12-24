import { useAutocomplete } from '@/main/hooks/useAutocomplete'

export const Autocomplete = () => {
  const { value } = useAutocomplete()

  if (!value) return null

  return <input
    tabIndex={-1} disabled value={value}
    className="pointer-events-none absolute inset-0 z-10 h-10 w-full bg-transparent border-none outline-none whitespace-pre text-[var(--text-muted)]"
    style={{ fontSize: '20px', lineHeight: '40px', padding: 0 }}
  />
}
