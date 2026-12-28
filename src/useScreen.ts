import { useEffect, useState } from 'react'

export type Screen = { name: 'main' | 'info' | 'cars' | 'history' } | { name: 'edit-car'; carId: string | null }

const MAIN: Screen = { name: 'main' }

/** Keeps screens in the browser history so the phone's own back button works. */
export function useScreen() {
  const [screen, setScreen] = useState<Screen>(MAIN)

  useEffect(() => {
    // A reload always starts on the calculator.
    window.history.replaceState(MAIN, '')
    const onPop = (e: PopStateEvent) => setScreen((e.state as Screen | null) ?? MAIN)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const open = (next: Screen) => {
    window.history.pushState(next, '')
    setScreen(next)
  }
  return { screen, open, back: () => window.history.back() }
}
