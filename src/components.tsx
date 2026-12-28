import { useId, type CSSProperties, type ReactNode } from 'react'
import { parse } from './form'
import { textAt, thumbAt, trackMax, trackPosition, type SliderRange, type SliderScale } from './slider'

interface NumberInputProps {
  id?: string
  label?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  describedBy?: string
  suffix?: string
}

/** A number box with its unit. The outer label or `label` names it. */
export function NumberInput({ id, label, value, onChange, placeholder, describedBy, suffix }: NumberInputProps) {
  return (
    <span className="entry">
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
      {suffix && <span className="suffix">{suffix}</span>}
    </span>
  )
}

interface SliderProps {
  label: string
  /** Text from the number box, so the two always agree. */
  value: string
  range: SliderRange
  scale: SliderScale
  suffix: string
  onChange: (value: string) => void
}

const place = (at: number) => ({ '--at': at }) as CSSProperties

export function Slider({ label, value, range, scale, suffix, onChange }: SliderProps) {
  const thumb = thumbAt(value, range)
  const update = (n: number) => onChange(textAt(n, range))
  // The label always matches the box, even past the end of the track. Blank or absurd numbers show none.
  const typed = parse(value)
  const shown = typed < 1000 ? typed : undefined
  const reading = shown === undefined ? 'not set' : scale.format(shown)
  const amount = `${value.trim()} ${suffix}`
  return (
    <div className="slider">
      {shown !== undefined && (
        <span className="slider-value" style={place(trackPosition(shown, range))} aria-hidden="true">
          {reading}
        </span>
      )}
      <input
        type="range"
        aria-label={`${label} slider`}
        aria-valuetext={suffix === 'gal' && shown !== undefined ? `${amount}, ${reading}` : reading}
        min={range.min}
        max={trackMax(range)}
        step={range.step}
        value={thumb}
        style={place(trackPosition(thumb, range))}
        onChange={(e) => update(Number(e.target.value))}
        // Tapping the thumb without moving it fills in a blank box, e.g. 0 for an empty tank.
        onPointerUp={() => value.trim() === '' && update(thumb)}
      />
      <div className="scale" aria-hidden="true">
        {scale.marks.map((m) => (
          <span key={m.label} style={place(m.at)}>
            {m.label}
          </span>
        ))}
      </div>
    </div>
  )
}

interface RowProps {
  label: string
  value: string
  onChange: (value: string) => void
  suffix?: string
  placeholder?: string
  note?: string
  range?: SliderRange
  scale?: SliderScale
  /** What the slider shows, when that differs from the text in the box. */
  sliderValue?: string
  onSlide?: (value: string) => void
}

/** One line of a card: label, then a slider when there is a range, then the number box. */
export function Row({ label, value, onChange, suffix, placeholder, note, range, scale, sliderValue, onSlide }: RowProps) {
  const id = useId()
  return (
    <div className="row">
      <div className="row-line">
        <label htmlFor={id}>{label}</label>
        {range && scale && (
          <Slider
            label={label}
            value={sliderValue ?? value}
            range={range}
            scale={scale}
            suffix={suffix ?? ''}
            onChange={onSlide ?? onChange}
          />
        )}
        <NumberInput
          id={id}
          value={value}
          onChange={onChange}
          suffix={suffix}
          placeholder={placeholder}
          describedBy={note && `${id}-note`}
        />
      </div>
      {note && (
        <p className="note" id={`${id}-note`}>
          {note}
        </p>
      )}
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

/** `label` names a card for screen readers when it has no visible title. */
export function Card({ title, label, children }: { title?: string; label?: string; children: ReactNode }) {
  return (
    <section className="card" aria-label={label}>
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
