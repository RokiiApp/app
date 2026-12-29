import { useEffect, useRef, useState } from 'react'
import type { ToastInput, ToastOptions } from '@rokii/api/renderer'
import { SHOW_TOAST_EVENT } from '@/services/toast'

type ActiveToast = ToastOptions & {
    id: number
}

const normalizeToast = (input: ToastInput): ToastOptions => {
    return typeof input === 'string' ? { message: input } : input
}

export const Toast = () => {
    const [toast, setToast] = useState<ActiveToast | null>(null)
    const [isLeaving, setIsLeaving] = useState(false)
    const nextId = useRef(0)

    useEffect(() => {
        const showToast = (event: Event) => {
            const input = (event as CustomEvent<ToastInput>).detail
            setIsLeaving(false)
            setToast({ ...normalizeToast(input), id: ++nextId.current })
        }

        window.addEventListener(SHOW_TOAST_EVENT, showToast)
        return () => window.removeEventListener(SHOW_TOAST_EVENT, showToast)
    }, [])

    useEffect(() => {
        if (!toast) return
        setIsLeaving(false)

        const timeout = window.setTimeout(() => setIsLeaving(true), toast.duration ?? 3000)
        return () => window.clearTimeout(timeout)
    }, [toast])

    useEffect(() => {
        if (!isLeaving) return
        const timeout = window.setTimeout(() => setToast(null), 200)
        return () => window.clearTimeout(timeout)
    }, [isLeaving])

    if (!toast) return null

    const accent = toast.type === 'error'
        ? 'border-red-500'
        : toast.type === 'success'
            ? 'border-emerald-500'
            : toast.type === 'warning'
                ? 'border-amber-500'
                : 'border-blue-500'

    return (
        <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed bottom-4 right-4 z-[100]"
        >
            <div
                key={toast.id}
                className={`pointer-events-auto max-w-md rounded-lg border-l-4 ${accent} border-y border-r border-[var(--control-border)] bg-[var(--surface)] px-4 py-3 shadow-lg animate-in fade-in-0 slide-in-from-right-4 duration-200 ${isLeaving ? 'animate-out fade-out-0 slide-out-to-right-4 duration-200' : ''}`}
            >
                {toast.title && (
                    <div className="mb-0.5 text-sm font-semibold">{toast.title}</div>
                )}
                <div className="text-sm">{toast.message}</div>
            </div>
        </div>
    )
}
