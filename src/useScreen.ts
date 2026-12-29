import { useEffect, useState } from 'react'

export type TabName = 'main' | 'cars' | 'history' | 'info'
/** "fuel" is the calculator with the Tank and fuel panel open. */
export type Screen = { name: TabName | 'fuel' } | { name: 'edit-car'; carId: string | null }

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

  const back = () => window.history.back()
  const open = (next: Screen) => {
    window.history.pushState(next, '')
    setScreen(next)
  }
  /** Tabs sit one step above the calculator, so Back from any tab returns to it. */
  const openTab = (name: TabName) => {
    if (name === screen.name) return
    if (name === 'main') back()
    else if (screen.name === 'main') open({ name })
    else {
      window.history.replaceState({ name }, '')
      setScreen({ name })
    }
  }
  return { screen, open, openTab, back }
}
