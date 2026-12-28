import { NumberField, QuickPick, Section, Segmented } from './components'
import { autoTankOctane, changeUnit, fmtOctane, isCarriedOver, type FormState, type Mode } from './form'

const TARGETS = ['20', '30', '45', '50', '60'].map((value) => ({ value, label: `E${value}` }))
const OCTANES = ['87', '89', '91', '93'].map((value) => ({ value, label: value }))

interface Props {
  mode: Mode
  form: FormState
  onChange: (form: FormState) => void
}

export function Calculator({ mode, form, onChange }: Props) {
  const set = (key: keyof FormState) => (value: string) => onChange({ ...form, [key]: value })
  const unit = form.unit === 'gal' ? 'gal' : '%'
  const auto = autoTankOctane(form)
  const autoText = Number.isNaN(auto) ? '–' : fmtOctane(auto)
  const carried = isCarriedOver(form)
  const typedOctane = form.tankOctane.trim()

  return (
    <>
      <Section
        title="In the tank now"
        action={
          <Segmented
            className="small"
            label="Measure fuel in"
            options={[{ value: 'gal', label: 'Gallons' }, { value: '%', label: '% full' }]}
            value={form.unit}
            onChange={(u) => onChange(changeUnit(form, u))}
          />
        }
      >
        <div className="row three">
          <NumberField label="Tank size" value={form.tankSize} onChange={set('tankSize')} suffix="gal" />
          <NumberField label="Fuel now" value={form.level} onChange={set('level')} suffix={unit} />
          <NumberField label="Ethanol" value={form.tankEthanol} onChange={set('tankEthanol')} suffix="%" />
        </div>
        {carried && <p className="note">Ethanol and octane carried over from your last fill-up.</p>}
      </Section>

      {mode === 'target' ? (
        <Section
          title="Fill to"
          action={
            <Segmented
              className="small"
              label="Fill to"
              options={[{ value: 'full', label: 'Full' }, { value: 'level', label: 'Other level' }]}
              value={form.fillFull ? 'full' : 'level'}
              onChange={(v) => onChange({ ...form, fillFull: v === 'full' })}
            />
          }
        >
          {!form.fillFull && (
            <NumberField label="Total fuel after filling" value={form.fillLevel} onChange={set('fillLevel')} suffix={unit} />
          )}
          <QuickPick
            label="Target ethanol"
            picks={TARGETS}
            value={form.target}
            onChange={set('target')}
            customLabel="Target ethanol percent"
            suffix="%"
          />
        </Section>
      ) : (
        <Section title="Adding">
          <div className="row two">
            <NumberField label="E85" value={form.addE85} onChange={set('addE85')} suffix="gal" placeholder="0" />
            <NumberField label="Pump gas" value={form.addGas} onChange={set('addGas')} suffix="gal" placeholder="0" />
          </div>
        </Section>
      )}

      <Section title="At the station">
        <QuickPick
          label="Pump gas octane"
          picks={OCTANES}
          value={form.gasOctane}
          onChange={set('gasOctane')}
          customLabel="Pump gas octane"
        />
        <NumberField
          label="Ethanol in the E85"
          value={form.e85Ethanol}
          onChange={set('e85Ethanol')}
          suffix="%"
          note="Varies by station and season. Test it or check the pump label if you can."
        />
      </Section>

      <details className="more">
        <summary>
          <span className="more-title">More settings</span>
          <span className="more-values">
            Pump gas {form.gasEthanol.trim() || '–'}% ethanol, tank octane {typedOctane || `${autoText} (${carried ? 'last fill-up' : 'estimated'})`}
          </span>
        </summary>
        <div className="row two">
          <NumberField label="Ethanol in pump gas" value={form.gasEthanol} onChange={set('gasEthanol')} suffix="%" />
          <NumberField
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
        </div>
      </details>
    </>
  )
}
