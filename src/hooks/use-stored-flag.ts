'use client'

import { useCallback, useSyncExternalStore } from 'react'

/**
 * A boolean persisted in localStorage ("has the user dismissed X?").
 *
 * Reads through useSyncExternalStore rather than a useEffect + setState pair,
 * so the value is correct on the first client render with no extra pass.
 * The server snapshot is `true` (treat as dismissed), so server-rendered HTML
 * never flashes a banner or modal the user already closed.
 */

const listeners = new Set<() => void>()

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  window.addEventListener('storage', onChange)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener('storage', onChange)
  }
}

function read(key: string): boolean {
  try {
    return localStorage.getItem(key) !== null
  } catch {
    // Private mode or blocked storage: behave as "not set".
    return false
  }
}

export function useStoredFlag(key: string): [boolean, () => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => true
  )

  const set = useCallback(() => {
    try {
      localStorage.setItem(key, 'true')
    } catch {
      // Ignore: the flag just won't persist.
    }
    listeners.forEach((l) => l())
  }, [key])

  return [value, set]
}
