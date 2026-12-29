import { fmtBlend, fmtGallons, fmtOctane, type Mode, type Outcome } from './form'

export function Result({ mode, outcome }: { mode: Mode; outcome: Outcome }) {
  const blend = outcome.kind === 'result' ? outcome.blend : undefined
  const warning = outcome.kind === 'result' && outcome.warning
  const ethanol = blend ? fmtBlend(blend.ethanol) : '–'
  const octane = blend ? fmtOctane(blend.octane) : '–'

  return (
    <section className="result" aria-label="Result" aria-live="polite">
      {mode === 'target' ? (
        <div className="blocks">
          <Block look="e85" label="Add E85" value={blend && fmtGallons(blend.e85Gallons)} unit="gallons" />
          <Block look="gas" label="Add pump gas" value={blend && fmtGallons(blend.gasGallons)} unit="gallons" />
        </div>
      ) : (
        <div className="blocks">
          <Block look="blend" label="Your blend" value={blend && ethanol} unit="ethanol" />
          <Block look="octane" label="Estimated" value={blend && octane} unit="octane" />
        </div>
      )}
      {blend && (
        <p className="outcome">
          {mode === 'target' ? (
            <>
              Makes <strong>{ethanol}</strong>, estimated octane <strong>{octane}</strong>
            </>
          ) : (
            <>
              Total in tank <strong>{fmtGallons(blend.totalGallons)} gal</strong>
            </>
          )}
        </p>
      )}
      {outcome.message && <p className={warning ? 'message warning' : 'outcome'}>{outcome.message}</p>}
    </section>
  )
}

function Block({ look, label, value, unit }: { look: string; label: string; value?: string; unit: string }) {
  return (
    <div className={`block ${look}`}>
      <span className="big-label">{label}</span>
      <span className="big-value">{value ?? '–'}</span>
      <span className="big-label">{unit}</span>
    </div>
  )
}
