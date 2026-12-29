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

/** Whole-gallon marks for a tank of this size, on a slider that covers all of it. At most 10 gaps, so they stay readable. */
export function gallonMarks(gallons: number, range: SliderRange): Mark[] {
  if (!(gallons > 0)) return []
  const step = [0.5, 1, 2, 5, 10, 20, 50, 100].find((n) => gallons / n <= 10) ?? gallons
  const marks: Mark[] = []
  for (let v = 0; v <= gallons + 1e-9; v += step) {
    marks.push({ at: trackPosition((v / gallons) * range.max, range), label: String(v) })
  }
  return marks
}

/** Empty, half and full, like the gauge in the car. */
export const gaugeMarks = (range: SliderRange): Mark[] =>
  [['E', 0], ['1/2', 0.5], ['F', 1]].map(([label, share]) => ({
    at: trackPosition(Number(share) * range.max, range),
    label: String(label),
  }))

/** How full the tank is, for the label above the thumb. */
export const percentFull = (value: number, range: SliderRange) => `${Math.round((value / range.max) * 100)}%`
