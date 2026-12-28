/** Rules for cars and fill-up history. Pure functions: each returns new data, nothing is saved here. */
import type { Blend } from './blend'
import { DEFAULT_FORM, isCarriedOver, isOctane, isPercent, parse, percentText, type FormState } from './form'
import type { Car, FillUp, SavedData } from './storage'

export const NO_CAR = 'No car'

// Not crypto.randomUUID: browsers block it on plain-http test addresses.
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

const findCar = (data: SavedData, id: string | null) => data.cars.find((c) => c.id === id)

/** The last blend for this car, or its usual pump gas if it has no history. */
function startingTank(data: SavedData, carId: string | null): Pick<FormState, 'tankEthanol' | 'lastBlend'> {
  const last = data.fillUps.find((f) => f.carId === carId)
  if (last) {
    return { tankEthanol: percentText(last.ethanol), lastBlend: { ethanol: last.ethanol, octane: last.octane } }
  }
  return { tankEthanol: findCar(data, carId)?.gasEthanol ?? DEFAULT_FORM.gasEthanol, lastBlend: null }
}

/** A fresh calculator for a car. The fuel level is left for the user. */
export function formForCar(data: SavedData, carId: string | null): FormState {
  const car = findCar(data, carId)
  const usual = car && {
    tankSize: car.tankSize,
    target: car.target,
    gasOctane: car.gasOctane,
    gasEthanol: car.gasEthanol,
    e85Ethanol: car.e85Ethanol,
  }
  return { ...DEFAULT_FORM, ...usual, ...startingTank(data, carId) }
}

/** After a save, keep today's settings but start the next fill from the new blend. */
export function formAfterFillUp(data: SavedData, form: FormState): FormState {
  return {
    ...form,
    level: '',
    addGas: '',
    addE85: '',
    tankOctane: '',
    ...startingTank(data, data.lastCarId),
  }
}

export function addFillUp(data: SavedData, blend: Blend, date: Date): SavedData {
  const car = findCar(data, data.lastCarId)
  const entry: FillUp = {
    id: newId(),
    date: date.toISOString(),
    carId: car?.id ?? null,
    carName: car?.name ?? NO_CAR,
    gasGallons: blend.gasGallons,
    e85Gallons: blend.e85Gallons,
    ethanol: blend.ethanol,
    octane: blend.octane,
  }
  return { ...data, fillUps: [entry, ...data.fillUps] }
}

/** Removes an entry. If the calculator was still using its blend, falls back to the one before. */
export function removeFillUp(data: SavedData, form: FormState, id: string): { data: SavedData; form: FormState } {
  const next = { ...data, fillUps: data.fillUps.filter((f) => f.id !== id) }
  const wasLatest = data.fillUps.find((f) => f.carId === data.lastCarId)?.id === id
  if (!wasLatest) return { data: next, form }
  const tank = startingTank(next, data.lastCarId)
  return { data: next, form: isCarriedOver(form) ? { ...form, ...tank } : { ...form, lastBlend: tank.lastBlend } }
}

/** Adds or updates a car. A new car becomes the selected one. */
export function saveCar(data: SavedData, car: Car): SavedData {
  const exists = data.cars.some((c) => c.id === car.id)
  return {
    ...data,
    cars: exists ? data.cars.map((c) => (c.id === car.id ? car : c)) : [...data.cars, car],
    lastCarId: exists ? data.lastCarId : car.id,
    fillUps: data.fillUps.map((f) => (f.carId === car.id ? { ...f, carName: car.name } : f)),
  }
}

/** Removes the car but keeps its fill-ups in the history list. */
export function removeCar(data: SavedData, id: string): SavedData {
  return {
    ...data,
    cars: data.cars.filter((c) => c.id !== id),
    lastCarId: data.lastCarId === id ? null : data.lastCarId,
  }
}

/** Returns what to fix, or undefined when the car is ready to save. */
export function carProblem(car: Car): string | undefined {
  if (!car.name.trim()) return 'Give the car a name.'
  if (!(parse(car.tankSize) > 0)) return 'Enter the tank size in gallons.'
  if (!isPercent(parse(car.target))) return 'Enter a usual target from 0 to 100%.'
  if (!isOctane(parse(car.gasOctane))) return 'Enter a pump gas octane from 70 to 120.'
  if (!isPercent(parse(car.gasEthanol))) return 'Enter the pump gas ethanol, from 0 to 100%.'
  if (!isPercent(parse(car.e85Ethanol))) return 'Enter the E85 ethanol, from 0 to 100%.'
  return undefined
}
