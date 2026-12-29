import { useState } from 'react'
import { NumberInput, Options, Row } from './components'
import { isCarriedOver, parse, type FormState, type Mode } from './form'
import { fuelRange, gallonMarks, gaugeMarks, percentFull, PERCENT_FULL } from './slider'

const TARGETS = ['20', '30', '45', '50', '60'].map((value) => ({ value, label: `E${value}` }))

interface Props {
  mode: Mode
  form: FormState
  onChange: (form: FormState) => void
  onMode: (mode: Mode) => void
  onEdit: () => void
}

/** Only what changes at every fill-up. Everything else is one tap away, behind the summary. */
export function Calculator({ mode, form, onChange, onMode, onEdit }: Props) {
  const set = (key: keyof FormState) => (value: string) => onChange({ ...form, [key]: value })
  const [typingSize, setTypingSize] = useState(false)

  const size = parse(form.tankSize)
  const levelRange = form.unit === '%' ? PERCENT_FULL : fuelRange(size)
  const level = form.unit === '%' ? (parse(form.level) / 100) * size : parse(form.level)
  const roomRange = fuelRange(size - level)
  const room = roomRange && { range: roomRange, above: gallonMarks(roomRange.max, roomRange) }

  return (
    <>
      {/* Asked here only until it's known, and kept in place while it's being typed. */}
      {(!(size > 0) || typingSize) && (
        <section className="question" onFocus={() => setTypingSize(true)} onBlur={() => setTypingSize(false)}>
          <Row label="How big is your tank?" value={form.tankSize} onChange={set('tankSize')} suffix="gal" />
        </section>
      )}

      <section className="question">
        <Row
          label="How much fuel is left?"
          value={form.level}
          onChange={set('level')}
          suffix={form.unit}
          slider={
            levelRange && {
              range: levelRange,
              above: gallonMarks(size, levelRange),
              below: gaugeMarks(levelRange),
              format: (value) => percentFull(value, levelRange),
            }
          }
        />
      </section>

      {mode === 'target' ? (
        <section className="question">
          <div className="row row-line">
            <h2>What blend do you want?</h2>
            <NumberInput label="Target ethanol percent" value={form.target} onChange={set('target')} suffix="%" />
          </div>
          <Options look="chips" label="Common targets" options={TARGETS} value={form.target} onChange={set('target')} />
        </section>
      ) : (
        <section className="question">
          <h2>How much are you adding?</h2>
          <Row label="E85" value={form.addE85} onChange={set('addE85')} suffix="gal" placeholder="0" slider={room} />
          <Row label="Pump gas" value={form.addGas} onChange={set('addGas')} suffix="gal" placeholder="0" slider={room} />
        </section>
      )}

      <button type="button" className="summary" onClick={onEdit}>
        <span>
          <strong>
            {size > 0 ? `${form.tankSize.trim()} gal tank` : 'Tank size not set'}, E{form.tankEthanol.trim() || '–'}{' '}
            {isCarriedOver(form) ? 'from last fill-up' : 'in it'}
          </strong>
          <span>
            {form.gasOctane.trim() || '–'} pump gas, E85 at {form.e85Ethanol.trim() || '–'}%
            {mode === 'target' && !form.fillFull && `, fill to ${form.fillLevel}${form.unit === '%' ? '%' : ' gal'}`}
          </span>
        </span>
        <span className="edit">Edit</span>
      </button>

      <button type="button" className="link" onClick={() => onMode(mode === 'target' ? 'mix' : 'target')}>
        {mode === 'target' ? 'Try my own amounts' : 'Back to target blend'}
      </button>
    </>
  )
}

