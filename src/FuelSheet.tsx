import { useEffect, useRef } from 'react'
import { Options, Row } from './components'
import { autoTankOctane, changeUnit, fmtOctane, isCarriedOver, type FormState, type Mode } from './form'

const UNITS = [
  { value: 'gal', label: 'Gallons' },
  { value: '%', label: '% full' },
] as const

interface Props {
  mode: Mode
  form: FormState
  onChange: (form: FormState) => void
  onClose: () => void
}

/** The numbers that rarely change, on a panel that slides over the calculator. */
export function FuelSheet({ mode, form, onChange, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
    // Focusing a box would pop the keyboard up straight away.
    heading.current?.focus()
  }, [])

  const set = (key: keyof FormState) => (value: string) => onChange({ ...form, [key]: value })
  const auto = autoTankOctane(form)
  const carried = isCarriedOver(form)

  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-labelledby="sheet-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      // A tap that lands on the dialog itself is on the dimmed area outside the panel.
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="sheet-body">
        <h2 id="sheet-title" ref={heading} tabIndex={-1}>
          Tank and fuel
        </h2>
        <Row label="Tank size" value={form.tankSize} onChange={set('tankSize')} suffix="gal" />
        {mode === 'target' && (
          <Row
            label="Fill to"
            value={form.fillFull ? '' : form.fillLevel}
            placeholder="Full"
            // A blank box means full.
            onChange={(value) => onChange({ ...form, fillLevel: value, fillFull: value.trim() === '' })}
            suffix={form.fillFull ? undefined : form.unit}
          />
        )}
        <Row label="Ethanol in tank" value={form.tankEthanol} onChange={set('tankEthanol')} suffix="%" />
        <Row
          label={carried ? 'Tank octane (last fill-up)' : 'Tank octane (estimated)'}
          value={form.tankOctane}
          onChange={set('tankOctane')}
          placeholder={Number.isNaN(auto) ? '–' : fmtOctane(auto)}
        />
        <Row label="Ethanol in E85" value={form.e85Ethanol} onChange={set('e85Ethanol')} suffix="%" />
        <Row label="Pump gas octane" value={form.gasOctane} onChange={set('gasOctane')} />
        <Row label="Ethanol in pump gas" value={form.gasEthanol} onChange={set('gasEthanol')} suffix="%" />
        <div className="row row-line">
          <span>Enter fuel in</span>
          <Options label="Enter fuel in" options={UNITS} value={form.unit} onChange={(u) => onChange(changeUnit(form, u))} />
        </div>
        <button type="button" className="primary" onClick={onClose}>
          Done
        </button>
      </div>
    </dialog>
  )
}
