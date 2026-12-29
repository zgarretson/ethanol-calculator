import type { Theme } from './storage'

const LIGHT = '#ffffff'
const DARK = '#0d1411'

/** Applies the chosen theme. "auto" follows the phone, which the stylesheet handles by itself. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement
  if (theme === 'auto') delete root.dataset.theme
  else root.dataset.theme = theme

  // Color of the phone's status bar: one tag for each phone setting, see index.html.
  const setBar = (scheme: 'light' | 'dark', color: string) =>
    document.querySelector(`meta[name="theme-color"][media*="${scheme}"]`)?.setAttribute('content', color)
  setBar('light', theme === 'dark' ? DARK : LIGHT)
  setBar('dark', theme === 'light' ? LIGHT : DARK)
}
