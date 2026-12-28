import type { Blend } from './blend'
import { fmtBlend, fmtGallons, fmtOctane, parse, type Mode, type Outcome } from './form'

export function Result({ mode, outcome, tankSize }: { mode: Mode; outcome: Outcome; tankSize: string }) {
  const blend = outcome.kind === 'result' ? outcome.blend : undefined
  const warning = outcome.kind === 'result' && outcome.warning
  const ethanol = blend ? fmtBlend(blend.ethanol) : '–'
  const octane = blend ? fmtOctane(blend.octane) : '–'

  return (
    <section className="result" aria-label="Result" aria-live="polite">
      {mode === 'target' ? (
        <>
          <div className="pumps">
            <Big fuel="e85" label="Add E85" value={blend ? fmtGallons(blend.e85Gallons) : '–'} unit="gal" />
            <Big fuel="gas" label="Add pump gas" value={blend ? fmtGallons(blend.gasGallons) : '–'} unit="gal" />
          </div>
          <TankBar blend={blend} size={parse(tankSize)} />
          <dl className="facts">
            <Fact label="Makes" value={ethanol} />
            <Fact label="Estimated octane" value={octane} />
          </dl>
        </>
      ) : (
        <>
          <div className="pumps mix">
            <Big label="Your blend" value={ethanol} />
            <Big label="Estimated octane" value={octane} />
          </div>
          <TankBar blend={blend} size={parse(tankSize)} />
          <dl className="facts">
            <Fact label="Total in tank" value={blend ? `${fmtGallons(blend.totalGallons)} gal` : '–'} />
          </dl>
        </>
      )}
      {outcome.message && <p className={warning ? 'message warning' : 'message'}>{outcome.message}</p>}
    </section>
  )
}

/** The tank from empty to full: what's in it, then E85, then pump gas. The same facts are in the text. */
function TankBar({ blend, size }: { blend?: Blend; size: number }) {
  const parts = blend && {
    old: blend.totalGallons - blend.e85Gallons - blend.gasGallons,
    e85: blend.e85Gallons,
    gas: blend.gasGallons,
    space: size > blend.totalGallons ? size - blend.totalGallons : 0,
  }
  return (
    <div className="tank-bar" aria-hidden="true">
      {parts &&
        Object.entries(parts).map(
          ([name, gallons]) => gallons > 1e-6 && <i key={name} className={name} style={{ flexGrow: gallons }} />,
        )}
    </div>
  )
}

/** `fuel` puts the amount on that fuel's color, matching the tank bar. */
function Big({ label, value, unit, fuel }: { label: string; value: string; unit?: string; fuel?: 'e85' | 'gas' }) {
  return (
    <div className={fuel ? `big block ${fuel}` : 'big'}>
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
