/**
 * Phone keyboards cover the page without resizing it, which can push the result off screen.
 * This keeps the app sized to the part of the screen that is actually visible.
 */
export function trackViewport() {
  const vv = window.visualViewport
  if (!vv) return
  const root = document.documentElement
  const update = () => {
    // Ignore pinch zoom, which also shrinks the visual viewport.
    if (vv.scale > 1.01) return
    root.style.setProperty('--app-height', `${vv.height}px`)
    root.style.setProperty('--app-top', `${vv.offsetTop}px`)
    root.classList.toggle('keyboard-open', window.innerHeight - vv.height > 150)
  }
  let lastHeight = vv.height
  vv.addEventListener('resize', () => {
    update()
    if (vv.height < lastHeight) document.activeElement?.scrollIntoView({ block: 'center' })
    lastHeight = vv.height
  })
  vv.addEventListener('scroll', update)
  update()
}
