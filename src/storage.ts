/** The only place that touches localStorage. Everything is one versioned record. */
const KEY = 'ethanol-calculator'
const VERSION = 1

/** Number fields hold the text the user typed, ready to drop into the calculator's boxes. */
export interface Car {
  id: string
  name: string
  tankSize: string
  target: string
  gasOctane: string
  gasEthanol: string
  e85Ethanol: string
}

export interface FillUp {
  id: string
  /** ISO date and time. */
  date: string
  /** null when no car was selected. */
  carId: string | null
  /** Kept with the entry so it still reads correctly after the car is deleted. */
  carName: string
  gasGallons: number
  e85Gallons: number
  /** Fraction, 0 to 1, unrounded. */
  ethanol: number
  octane: number
}

export const THEMES = ['auto', 'light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

export interface SavedData {
  version: typeof VERSION
  theme: Theme
  safetyNoteSeen: boolean
  cars: Car[]
  lastCarId: string | null
  /** Newest first. */
  fillUps: FillUp[]
}

export const EMPTY: SavedData = {
  version: VERSION,
  theme: 'auto',
  safetyNoteSeen: false,
  cars: [],
  lastCarId: null,
  fillUps: [],
}

type Loose = Record<string, unknown>
const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null

const CAR_TEXT = ['id', 'name', 'tankSize', 'target', 'gasOctane', 'gasEthanol', 'e85Ethanol']
const isCar = (v: unknown): v is Car => isObject(v) && CAR_TEXT.every((k) => typeof v[k] === 'string')

const isFillUp = (v: unknown): v is FillUp =>
  isObject(v) &&
  ['id', 'date', 'carName'].every((k) => typeof v[k] === 'string') &&
  !Number.isNaN(Date.parse(v.date as string)) &&
  (v.carId === null || typeof v.carId === 'string') &&
  ['gasGallons', 'e85Gallons', 'ethanol', 'octane'].every((k) => Number.isFinite(v[k]))

/** Reads saved text, dropping anything damaged and keeping the rest. */
export function parseSaved(text: string | null): SavedData {
  let data: unknown
  try {
    data = JSON.parse(text ?? 'null')
  } catch {
    return EMPTY
  }
  if (!isObject(data) || data.version !== VERSION) return EMPTY
  const cars = Array.isArray(data.cars) ? data.cars.filter(isCar) : []
  return {
    version: VERSION,
    theme: THEMES.find((t) => t === data.theme) ?? 'auto',
    safetyNoteSeen: data.safetyNoteSeen === true,
    cars,
    lastCarId: cars.find((c) => c.id === data.lastCarId)?.id ?? null,
    fillUps: Array.isArray(data.fillUps) ? data.fillUps.filter(isFillUp) : [],
  }
}

export function load(): SavedData {
  try {
    return parseSaved(localStorage.getItem(KEY))
  } catch {
    return EMPTY // Storage is blocked; the calculator still works.
  }
}

/** Returns false if the phone refused to save (storage blocked or full). */
export function save(data: SavedData): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
