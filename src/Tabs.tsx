import type { ReactNode } from 'react'
import type { TabName } from './useScreen'

const TABS: { name: TabName; label: string; icon: ReactNode }[] = [
  { name: 'main', label: 'Blend', icon: <path d="M12 3S5.500 10.500 5.500 15a6.500 6.500 0 0 0 13 0C18.500 10.500 12 3 12 3z" /> },
  {
    name: 'cars',
    label: 'Cars',
    icon: (
      <>
        <path d="M3 16v-4l3-6h12l3 6v4M3 12h18M10 17h4" />
        <circle cx="7.500" cy="17" r="2" />
        <circle cx="16.500" cy="17" r="2" />
      </>
    ),
  },
  {
    name: 'history',
    label: 'History',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  },
  {
    name: 'info',
    label: 'Settings',
    icon: (
      <>
        <path d="M4 7h9M18 7h2M4 17h2M11 17h9" />
        <circle cx="15.500" cy="7" r="2.500" />
        <circle cx="8.500" cy="17" r="2.500" />
      </>
    ),
  },
]

export function Tabs({ current, onOpen }: { current: TabName; onOpen: (name: TabName) => void }) {
  return (
    <nav className="tabs">
      {TABS.map((t) => (
        <button key={t.name} type="button" aria-current={t.name === current ? 'page' : undefined} onClick={() => onOpen(t.name)}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            {t.icon}
          </svg>
          {t.label}
        </button>
      ))}
    </nav>
  )
}
