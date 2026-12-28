/** Slider maths, kept apart from the UI so it can be tested. */
import { parse } from './form'

export interface SliderRange {
  min: number
  max: number
  step: number
}

/** The slider's track must end on a whole step, so an odd size like 13.2 gal gets a track to 13.5. */
export const trackMax = ({ min, max, step }: SliderRange) => min + Math.ceil((max - min) / step - 1e-9) * step

/** Where the thumb sits for the typed text. Blank or invalid text sits at the start. */
export function thumbAt(text: string, range: SliderRange): number {
  const n = parse(text)
  if (Number.isNaN(n)) return range.min
  return n >= range.max ? trackMax(range) : Math.max(range.min, n)
}

/** Text for the number box when the thumb is dragged. The end of the track means exactly max. */
export const textAt = (thumb: number, range: SliderRange) => String(Number(Math.min(thumb, range.max).toFixed(2)))

/** Fuel sliders: half gallons, or 5% steps. Undefined until there is something to slide over. */
export function fuelRange(max: number): SliderRange | undefined {
  return max > 0 ? { min: 0, max, step: 0.5 } : undefined
}
export const PERCENT_FULL: SliderRange = { min: 0, max: 100, step: 5 }

/** Only blends between the two fuels can be made, so the target slider covers just those. */
export function targetRange(gasEthanol: string, e85Ethanol: string): SliderRange {
  const min = Math.floor(parse(gasEthanol))
  const max = Math.ceil(parse(e85Ethanol))
  return min >= 0 && max <= 100 && max > min ? { min, max, step: 1 } : { min: 0, max: 100, step: 1 }
}

/** How far along the track a value sits, 0 to 1. */
export function trackPosition(value: number, range: SliderRange): number {
  if (value >= range.max) return 1
  return Math.max(0, (value - range.min) / (trackMax(range) - range.min))
}

export interface Mark {
  /** 0 to 1 along the track. */
  at: number
  label: string
}

/** What a slider writes above its handle and along its scale. */
export interface SliderScale {
  marks: Mark[]
  format: (value: number) => string
}

/** A mark at each round number, with at most `gaps` spaces between them so they stay readable. */
export function numberScale(range: SliderRange, unit: '%' | ' gal', gaps = 7): SliderScale {
  const format = (value: number) => `${Number(value.toFixed(1))}${unit}`
  const step = [0.5, 1, 2, 5, 10, 20, 50, 100].find((s) => (range.max - range.min) / s <= gaps) ?? range.max
  const marks: Mark[] = []
  for (let v = Math.ceil(range.min / step) * step; v <= range.max + 1e-9; v += step) {
    marks.push({ at: trackPosition(v, range), label: unit === '%' ? format(v) : String(v) })
  }
  return { marks, format }
}

/** Quarter marks like a fuel gauge, for a slider that covers the whole tank. */
export function tankScale(range: SliderRange): SliderScale {
  return {
    marks: [0, 25, 50, 75, 100].map((p) => ({ at: trackPosition((p / 100) * range.max, range), label: `${p}%` })),
    format: (value) => `${Math.round((value / range.max) * 100)}%`,
  }
}
