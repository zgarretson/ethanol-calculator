import { Card, Options, Page } from './components'
import type { Theme } from './storage'

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'light', label: 'Day' },
  { value: 'dark', label: 'Night' },
]

interface Props {
  theme: Theme
  onTheme: (theme: Theme) => void
}

export function SafetyText() {
  return (
    <p>
      Check that your car <strong>and its tune</strong> support the blend you’re aiming for. Cars that aren’t built or
      tuned for high ethanol can run lean or be damaged.
    </p>
  )
}

export function Info({ theme, onTheme }: Props) {
  return (
    <Page title="Settings and info">
      <Card title="Appearance">
        <Options label="Appearance" options={THEME_OPTIONS} value={theme} onChange={onTheme} />
        <p className="note">Auto follows your phone’s light or dark setting.</p>
      </Card>
      <Card title="Before you fill up">
        <SafetyText />
      </Card>
      <Card title="About the octane estimate">
        <p>
          Estimated octane is an approximation, and real fuel varies. It assumes the gasoline part of E85 is 84 octane
          and uses US pump octane, (R+M)/2. Don’t use it on its own to choose a tune.
        </p>
      </Card>
      <Card title="About E85">
        <p>
          E85 rarely contains exactly 85% ethanol. The app assumes 80% until you change it. An inexpensive ethanol
          tester gives you the real number.
        </p>
      </Card>
      <Card title="Put it on your home screen">
        <p>
          On iPhone, open this page in Safari, tap Share, then Add to Home Screen. On Android, open it in Chrome, tap the
          menu, then Add to Home screen or Install app. After the first visit it works with no signal.
        </p>
      </Card>
      <Card title="Your data">
        <p>
          Your cars and history stay on this device. Nothing is sent anywhere, so they can’t be recovered if you clear
          your browser data. On iPhone, add the app to your home screen before saving cars: the installed app and Safari
          keep separate data.
        </p>
      </Card>
    </Page>
  )
}
