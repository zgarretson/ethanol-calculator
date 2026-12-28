import { useRegisterSW } from 'virtual:pwa-register/react'

/** Phones keep installed apps open for days, so look for a new version whenever the app comes back into view. */
function checkOnReturn(registration: ServiceWorkerRegistration | undefined) {
  if (!registration) return
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') registration.update().catch(() => {}) // No signal: try next time.
  })
}

/** Must stay mounted on every screen, because it also registers the offline support. */
export function useAppUpdate() {
  const {
    needRefresh: [available, setAvailable],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW: (_url, registration) => checkOnReturn(registration) })
  return { available, install: () => void updateServiceWorker(), dismiss: () => setAvailable(false) }
}

export function UpdatePrompt({ onInstall, onDismiss }: { onInstall: () => void; onDismiss: () => void }) {
  return (
    <div className="notice">
      <span>Update available</span>
      <span>
        <button type="button" className="plain" onClick={onDismiss}>
          Later
        </button>
        <button type="button" className="plain" onClick={onInstall}>
          Update now
        </button>
      </span>
    </div>
  )
}
