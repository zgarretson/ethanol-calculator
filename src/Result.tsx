import { fmtBlend, fmtGallons, fmtOctane, type Mode, type Outcome } from './form'

export function Result({ mode, outcome }: { mode: Mode; outcome: Outcome }) {
  const blend = outcome.kind === 'result' ? outcome.blend : undefined
  const message = outcome.message
  const warning = outcome.kind === 'result' && outcome.warning

  const ethanol = blend ? fmtBlend(blend.ethanol) : '–'
  const octane = blend ? fmtOctane(blend.octane) : '–'

  return (
    <section className="result" aria-label="Result" aria-live="polite">
      {mode === 'target' ? (
        <>
          <div className="pumps">
            <Big className="e85" label="Add E85" value={blend ? fmtGallons(blend.e85Gallons) : '–'} unit="gal" />
            <Big className="gas" label="Add pump gas" value={blend ? fmtGallons(blend.gasGallons) : '–'} unit="gal" />
          </div>
          <dl className="facts">
            <Fact label="Blend" value={ethanol} />
            <Fact label="Estimated octane" value={octane} />
          </dl>
        </>
      ) : (
        <>
          <div className="pumps">
            <Big className="e85" label="Your blend" value={ethanol} />
            <Big className="gas" label="Estimated octane" value={octane} />
          </div>
          <dl className="facts">
            <Fact label="Total in tank" value={blend ? `${fmtGallons(blend.totalGallons)} gal` : '–'} />
          </dl>
        </>
      )}
      {message && <p className={warning ? 'message warning' : 'message'}>{message}</p>}
    </section>
  )
}

function Big({ className, label, value, unit }: { className: string; label: string; value: string; unit?: string }) {
  return (
    <div className={`big ${className}`}>
      <span className="big-label">{label}</span>
      <span className="big-value">
        {value}
        {unit && value !== '–' && <small> {unit}</small>}
      </span>
    </div>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
