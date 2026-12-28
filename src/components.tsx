import { useId, type ReactNode } from 'react'

interface NumberFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  suffix?: string
  placeholder?: string
  note?: string
}

export function NumberField({ label, value, onChange, suffix, placeholder, note }: NumberFieldProps) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-box">
        <NumberInput id={id} value={value} onChange={onChange} placeholder={placeholder} describedBy={note && `${id}-note`} />
        {suffix && <span className="suffix">{suffix}</span>}
      </div>
      {note && <p className="note" id={`${id}-note`}>{note}</p>}
    </div>
  )
}

interface NumberInputProps {
  id?: string
  label?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  describedBy?: string
}

function NumberInput({ id, label, value, onChange, placeholder, describedBy }: NumberInputProps) {
  return (
    <input
      id={id}
      aria-label={label}
      aria-describedby={describedBy}
      type="text"
      inputMode="decimal"
      enterKeyHint="done"
      autoComplete="off"
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onFocus={(e) => e.target.select()}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  )
}

interface SegmentedProps<T extends string> {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  className?: string
}

/** A row of options where exactly one is on. */
export function Segmented<T extends string>({ label, options, value, onChange, className = '' }: SegmentedProps<T>) {
  return (
    <div className={`segmented ${className}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

interface QuickPickProps {
  label: string
  picks: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
  customLabel: string
  suffix?: string
}

/** Quick-pick buttons plus a box for any other number. */
export function QuickPick({ label, picks, value, onChange, customLabel, suffix }: QuickPickProps) {
  return (
    <fieldset className="quick-pick">
      <legend>{label}</legend>
      <div className="picks">
        <Segmented label={label} options={picks} value={value} onChange={onChange} />
        <div className="input-box">
          <NumberInput label={customLabel} value={value} onChange={onChange} />
          {suffix && <span className="suffix">{suffix}</span>}
        </div>
      </div>
    </fieldset>
  )
}

export function Page({ title, onBack, children }: { title: string; onBack: () => void; children: ReactNode }) {
  return (
    <main className="page">
      <header className="page-head">
        <button type="button" className="plain" onClick={onBack}>
          ‹ Back
        </button>
        <h1>{title}</h1>
      </header>
      {/* Focusable so long pages can be scrolled from a keyboard. */}
      <div className="page-body" tabIndex={0} role="region" aria-label={title}>
        {children}
      </div>
    </main>
  )
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="section">
      <div className="section-head">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}
