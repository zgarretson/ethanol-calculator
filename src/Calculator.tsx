import { Card, NumberInput, Options, Row, Slider } from './components'
import { autoTankOctane, changeUnit, fmtOctane, isCarriedOver, parse, type FormState, type Mode } from './form'
import { fuelRange, numberScale, PERCENT_FULL, tankScale, targetRange } from './slider'

const TARGETS = ['20', '30', '45', '50', '60'].map((value) => ({ value, label: `E${value}` }))
const OCTANES = ['87', '89', '91', '93'].map((value) => ({ value, label: value }))
const UNITS = [
  { value: 'gal', label: 'Gallons' },
  { value: '%', label: '% full' },
] as const

interface Props {
  mode: Mode
  form: FormState
  onChange: (form: FormState) => void
}

export function Calculator({ mode, form, onChange }: Props) {
  const set = (key: keyof FormState) => (value: string) => onChange({ ...form, [key]: value })
  const auto = autoTankOctane(form)
  const autoText = Number.isNaN(auto) ? '–' : fmtOctane(auto)
  const carried = isCarriedOver(form)
  const typedOctane = form.tankOctane.trim()

  const size = parse(form.tankSize)
  const levelRange = form.unit === '%' ? PERCENT_FULL : fuelRange(size)
  const level = form.unit === '%' ? (parse(form.level) / 100) * size : parse(form.level)
  const levelScale = levelRange && tankScale(levelRange)
  const roomRange = fuelRange(size - level)
  const roomScale = roomRange && numberScale(roomRange, ' gal')
  const target = targetRange(form.gasEthanol, form.e85Ethanol)

  // A blank box or the end of the slider means full.
  const setFill = (value: string) => onChange({ ...form, fillLevel: value, fillFull: value.trim() === '' })
  const slideFill = (value: string) => setFill(levelRange && parse(value) >= levelRange.max ? '' : value)

  return (
    <>
      {mode === 'target' ? (
        <Card>
          <div className="row">
            <div className="row-line">
              <h2>Target ethanol</h2>
              <NumberInput label="Target ethanol percent" value={form.target} onChange={set('target')} suffix="%" />
            </div>
            <Slider
              label="Target ethanol"
              value={form.target}
              range={target}
              scale={numberScale(target, '%')}
              suffix="%"
              onChange={set('target')}
            />
            <Options look="chips" label="Common targets" options={TARGETS} value={form.target} onChange={set('target')} />
          </div>
        </Card>
      ) : (
        <Card title="Adding">
          <Row label="E85" value={form.addE85} onChange={set('addE85')} suffix="gal" placeholder="0" range={roomRange} scale={roomScale} />
          <Row label="Pump gas" value={form.addGas} onChange={set('addGas')} suffix="gal" placeholder="0" range={roomRange} scale={roomScale} />
        </Card>
      )}

      <Card
        title="Your tank"
        action={
          <Options label="Measure fuel in" options={UNITS} value={form.unit} onChange={(u) => onChange(changeUnit(form, u))} />
        }
      >
        <Row label="Tank size" value={form.tankSize} onChange={set('tankSize')} suffix="gal" />
        <Row label="Fuel now" value={form.level} onChange={set('level')} suffix={form.unit} range={levelRange} scale={levelScale} />
        <Row
          label="Ethanol in that fuel"
          value={form.tankEthanol}
          onChange={set('tankEthanol')}
          suffix="%"
          note={carried ? 'Ethanol and octane carried over from your last fill-up.' : undefined}
        />
        {mode === 'target' && (
          <Row
            label="Fill to"
            value={form.fillFull ? '' : form.fillLevel}
            placeholder="Full"
            onChange={setFill}
            suffix={form.fillFull ? undefined : form.unit}
            range={levelRange} scale={levelScale}
            sliderValue={form.fillFull && levelRange ? String(levelRange.max) : form.fillLevel}
            onSlide={slideFill}
          />
        )}
      </Card>

      <Card title="At the station">
        <div className="row">
          <div className="row-line">
            <span>Pump gas octane</span>
            <NumberInput label="Pump gas octane" value={form.gasOctane} onChange={set('gasOctane')} />
          </div>
          <Options look="chips" label="Common octanes" options={OCTANES} value={form.gasOctane} onChange={set('gasOctane')} />
        </div>
        <Row
          label="Ethanol in the E85"
          value={form.e85Ethanol}
          onChange={set('e85Ethanol')}
          suffix="%"
          note="Varies by station and season. Test it or check the pump label if you can."
        />
      </Card>

      <details className="card more">
        <summary>
          <h2>More settings</h2>
          <span className="note">
            Pump gas {form.gasEthanol.trim() || '–'}% ethanol, tank octane{' '}
            {typedOctane || `${autoText} (${carried ? 'last fill-up' : 'estimated'})`}
          </span>
        </summary>
        <Row label="Ethanol in pump gas" value={form.gasEthanol} onChange={set('gasEthanol')} suffix="%" />
        <Row
          label="Octane in the tank"
          value={form.tankOctane}
          onChange={set('tankOctane')}
          placeholder={autoText}
          note={
            typedOctane
              ? 'Clear this to go back to the estimate.'
              : carried
                ? 'From your last fill-up. Type to change it.'
                : 'Estimated from the tank’s ethanol. Type to change it.'
          }
        />
      </details>
    </>
  )
}
