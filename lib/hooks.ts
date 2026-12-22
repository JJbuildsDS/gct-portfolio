'use client'

import { useSyncExternalStore } from 'react'

/** A media query that reads false on the server and on the first paint. */
export function useMedia(query: string) {
    return useSyncExternalStore(
        (cb) => {
            const m = window.matchMedia(query)
            m.addEventListener('change', cb)
            return () => m.removeEventListener('change', cb)
        },
        () => window.matchMedia(query).matches,
        () => false,
    )
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')
