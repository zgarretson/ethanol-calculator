import { useId, type CSSProperties, type ReactNode } from 'react'
import { parse } from './form'
import { textAt, thumbAt, trackMax, trackPosition, type Mark, type SliderRange } from './slider'

interface NumberInputProps {
  id?: string
  label?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  suffix?: string
}

/** A number box with its unit. The outer label or `label` names it. */
export function NumberInput({ id, label, value, onChange, placeholder, suffix }: NumberInputProps) {
  return (
    <span className="entry">
      <input
        id={id}
        aria-label={label}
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
      {suffix && <span className="suffix">{suffix}</span>}
    </span>
  )
}

/** How a row's slider looks: its range, marks above and below the track, and a label that follows the thumb. */
export interface SliderLook {
  range: SliderRange
  above?: Mark[]
  below?: Mark[]
  format?: (value: number) => string
}

interface SliderProps extends SliderLook {
  label: string
  /** Text from the number box, so the two always agree. */
  value: string
  suffix: string
  onChange: (value: string) => void
}

const place = (at: number) => ({ '--at': at }) as CSSProperties

function Marks({ marks, side }: { marks: Mark[]; side: 'above' | 'below' }) {
  return (
    <div className={`marks ${side}`} aria-hidden="true">
      {marks.map((m) => (
        <span key={m.label} style={place(m.at)}>
          {m.label}
        </span>
      ))}
    </div>
  )
}

function Slider({ label, value, range, above, below, format, suffix, onChange }: SliderProps) {
  const thumb = thumbAt(value, range)
  const update = (n: number) => onChange(textAt(n, range))
  // The label always matches the box, even past the end of the track. Blank or absurd numbers show none.
  const typed = parse(value)
  const shown = typed < 1000 ? typed : undefined
  const reading = shown !== undefined && format?.(shown)
  const spoken = shown === undefined ? 'not set' : [suffix === 'gal' && `${value.trim()} gal`, reading].filter(Boolean).join(', ')
  return (
    <div className="slider">
      {format && (
        <div className="slider-value" aria-hidden="true">
          {shown !== undefined && <span style={place(trackPosition(shown, range))}>{reading}</span>}
        </div>
      )}
      {above && <Marks marks={above} side="above" />}
      <input
        type="range"
        aria-label={`${label} slider`}
        aria-valuetext={spoken}
        min={range.min}
        max={trackMax(range)}
        step={range.step}
        value={thumb}
        style={place(trackPosition(thumb, range))}
        onChange={(e) => update(Number(e.target.value))}
        // Tapping the thumb without moving it fills in a blank box, e.g. 0 for an empty tank.
        onPointerUp={() => value.trim() === '' && update(thumb)}
      />
      {below && <Marks marks={below} side="below" />}
    </div>
  )
}

interface RowProps {
  label: string
  value: string
  onChange: (value: string) => void
  suffix?: string
  placeholder?: string
  slider?: SliderLook
}

/** A label and its number box, with a slider underneath when there is a range to slide over. */
export function Row({ label, value, onChange, suffix, placeholder, slider }: RowProps) {
  const id = useId()
  return (
    <div className="row">
      <div className="row-line">
        <label htmlFor={id}>{label}</label>
        <NumberInput id={id} value={value} onChange={onChange} suffix={suffix} placeholder={placeholder} />
      </div>
      {slider && <Slider {...slider} label={label} value={value} suffix={suffix ?? ''} onChange={onChange} />}
    </div>
  )
}

interface OptionsProps<T extends string> {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  /** "switch" is one joined control; "chips" are separate buttons. */
  look?: 'switch' | 'chips'
}

/** A row of options where at most one is on. */
export function Options<T extends string>({ label, options, value, onChange, look = 'switch' }: OptionsProps<T>) {
  return (
    <div className={look} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="card">
      {title && <h2 className="card-head">{title}</h2>}
      {children}
    </section>
  )
}

/** A screen other than the calculator. Tab screens have no Back button because the tabs do that job. */
export function Page({ title, onBack, children }: { title: string; onBack?: () => void; children: ReactNode }) {
  return (
    <>
      <header className="bar">
        <h1>{title}</h1>
        {onBack && (
          <button type="button" className="pill" onClick={onBack}>
            Back
          </button>
        )}
      </header>
      {/* Focusable so long pages can be scrolled from a keyboard. */}
      <div className="scroll" tabIndex={0} role="region" aria-label={title}>
        {children}
      </div>
    </>
  )
}
