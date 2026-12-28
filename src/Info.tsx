import { Page, Segmented } from './components'
import type { Theme } from './storage'

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'light', label: 'Day' },
  { value: 'dark', label: 'Night' },
]

interface Props {
  theme: Theme
  onTheme: (theme: Theme) => void
  onBack: () => void
}

export function SafetyText() {
  return (
    <p>
      Check that your car <strong>and its tune</strong> support the blend you’re aiming for. Cars that aren’t built or
      tuned for high ethanol can run lean or be damaged.
    </p>
  )
}

export function Info({ theme, onTheme, onBack }: Props) {
  return (
    <Page title="Settings and info" onBack={onBack}>
      <h2>Appearance</h2>
      <Segmented label="Appearance" options={THEME_OPTIONS} value={theme} onChange={onTheme} />
      <p className="note">Auto follows your phone’s light or dark setting.</p>
      <h2>Before you fill up</h2>
      <SafetyText />
      <h2>About the octane estimate</h2>
      <p>
        Estimated octane is an approximation, and real fuel varies. It assumes the gasoline part of E85 is 84 octane
        and uses US pump octane, (R+M)/2. Don’t use it on its own to choose a tune.
      </p>
      <h2>About E85</h2>
      <p>
        E85 rarely contains exactly 85% ethanol. The app assumes 80% until you change it. An inexpensive ethanol
        tester gives you the real number.
      </p>
      <h2>Put it on your home screen</h2>
      <p>
        On iPhone, open this page in Safari, tap Share, then Add to Home Screen. On Android, open it in Chrome, tap the
        menu, then Add to Home screen or Install app. After the first visit it works with no signal.
      </p>
      <h2>Your data</h2>
      <p>
        Your cars and history stay on this device. Nothing is sent anywhere, so they can’t be recovered if you clear
        your browser data. On iPhone, add the app to your home screen before saving cars: the installed app and Safari
        keep separate data.
      </p>
    </Page>
  )
}
