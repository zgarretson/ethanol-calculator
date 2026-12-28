import { Page } from './components'
import { fmtBlend, fmtGallons, fmtOctane } from './form'
import type { FillUp } from './storage'

const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

interface Props {
  fillUps: FillUp[]
  onDelete: (id: string) => void
  onBack: () => void
}

export function History({ fillUps, onDelete, onBack }: Props) {
  return (
    <Page title="Fill-up history" onBack={onBack}>
      {fillUps.length === 0 ? (
        <p>No fill-ups yet. Tap “Save fill-up” on a result, and your next calculation starts from that blend.</p>
      ) : (
        <ul className="list">
          {fillUps.map((f) => {
            const date = dateFormat.format(new Date(f.date))
            return (
              <li key={f.id}>
                <div className="list-main">
                  <strong>
                    {fmtBlend(f.ethanol)}, est. {fmtOctane(f.octane)} octane
                  </strong>
                  <span>
                    {f.carName}, {date}
                  </span>
                  <span>
                    {fmtGallons(f.e85Gallons)} gal E85, {fmtGallons(f.gasGallons)} gal pump gas
                  </span>
                </div>
                <button
                  type="button"
                  className="outline"
                  aria-label={`Delete ${fmtBlend(f.ethanol)} fill-up from ${date}`}
                  onClick={() => {
                    if (window.confirm(`Delete the ${fmtBlend(f.ethanol)} fill-up from ${date}?`)) onDelete(f.id)
                  }}
                >
                  Delete
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Page>
  )
}
