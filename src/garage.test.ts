import { describe, expect, it } from 'vitest'
import type { Blend } from './blend'
import { compute, type FormState } from './form'
import { addFillUp, carProblem, formAfterFillUp, formForCar, removeCar, removeFillUp, saveCar } from './garage'
import { EMPTY, parseSaved, type Car, type SavedData } from './storage'

const wagon: Car = {
  id: 'a', name: 'Wagon', tankSize: '16', target: '40', gasOctane: '91', gasEthanol: '0', e85Ethanol: '75',
}
const coupe: Car = { ...wagon, id: 'b', name: 'Coupe', tankSize: '12' }

const blendOf = (form: FormState): Blend => {
  const o = compute('target', form)
  if (o.kind !== 'result') throw new Error(o.message)
  return o.blend
}
/** Saves a fill-up for the selected car, starting from the given fuel level. */
const fill = (data: SavedData, form: FormState) => {
  const next = addFillUp(data, blendOf(form), new Date('2026-12-28T12:00:00Z'))
  return { data: next, form: formAfterFillUp(next, form) }
}

describe('cars', () => {
  it('fills in the usual values and assumes usual pump gas with no history', () => {
    const data = saveCar(EMPTY, wagon)
    expect(data.lastCarId).toBe('a')
    const form = formForCar(data, 'a')
    expect(form).toMatchObject({
      tankSize: '16', target: '40', gasOctane: '91', gasEthanol: '0', e85Ethanol: '75',
      tankEthanol: '0', tankOctane: '', level: '', lastBlend: null,
    })
  })
  it('edits without changing the selection, and renames its history', () => {
    let data = saveCar(EMPTY, wagon)
    data = fill(data, { ...formForCar(data, 'a'), level: '4' }).data
    data = saveCar(saveCar(data, coupe), { ...wagon, name: 'Daily' })
    expect(data.lastCarId).toBe('b')
    expect(data.cars.map((c) => c.name)).toEqual(['Daily', 'Coupe'])
    expect(data.fillUps[0]?.carName).toBe('Daily')
  })
  it('deletes the car but keeps its history', () => {
    let data = saveCar(EMPTY, wagon)
    data = removeCar(fill(data, { ...formForCar(data, 'a'), level: '4' }).data, 'a')
    expect(data).toMatchObject({ cars: [], lastCarId: null })
    expect(data.fillUps).toHaveLength(1)
    expect(formForCar(data, null).lastBlend).toBeNull()
  })
  it('explains what is missing', () => {
    expect(carProblem(wagon)).toBeUndefined()
    expect(carProblem({ ...wagon, name: ' ' })).toContain('name')
    expect(carProblem({ ...wagon, tankSize: '0' })).toContain('tank size')
    expect(carProblem({ ...wagon, target: '120' })).toContain('target')
  })
})

describe('history', () => {
  const start = saveCar(EMPTY, wagon)
  const limited = { ...formForCar(start, 'a'), level: '13', target: '50' } // lands on an unround blend

  it('starts the next fill from the unrounded last blend', () => {
    const { data, form } = fill(start, limited)
    const saved = data.fillUps[0]!
    expect(saved.ethanol * 100).toBeCloseTo(14.0625, 6)
    expect(form).toMatchObject({ tankEthanol: '14.1', tankOctane: '', level: '' })
    const full = blendOf({ ...form, level: '16' })
    expect(full.ethanol).toBeCloseTo(saved.ethanol, 10)
    expect(full.octane).toBeCloseTo(saved.octane, 10)
  })
  it('lets the user override the carried ethanol and octane', () => {
    const { form } = fill(start, limited)
    const changed = blendOf({ ...form, level: '16', tankEthanol: '50' })
    expect(changed.ethanol).toBeCloseTo(0.5)
    expect(changed.octane).not.toBeCloseTo(form.lastBlend!.octane, 1)
    expect(blendOf({ ...form, level: '16', tankOctane: '90' }).octane).toBeCloseTo(90)
  })
  it('keeps each car’s blend separate', () => {
    const data = saveCar(fill(start, limited).data, coupe)
    expect(formForCar(data, 'b').lastBlend).toBeNull()
    expect(formForCar(data, 'a').tankEthanol).toBe('14.1')
  })
  it('falls back to the entry before, then to pump gas, as entries are deleted', () => {
    const one = fill(start, limited)
    const two = fill(one.data, { ...one.form, level: '4', target: '40' })
    expect(two.form.tankEthanol).toBe('40')
    const back = removeFillUp(two.data, two.form, two.data.fillUps[0]!.id)
    expect(back.form.tankEthanol).toBe('14.1')
    const none = removeFillUp(back.data, back.form, back.data.fillUps[0]!.id)
    expect(none.form).toMatchObject({ tankEthanol: '0', lastBlend: null })
  })
  it('leaves a typed value alone when an entry is deleted', () => {
    const one = fill(start, limited)
    const out = removeFillUp(one.data, { ...one.form, tankEthanol: '25' }, one.data.fillUps[0]!.id)
    expect(out.form.tankEthanol).toBe('25')
  })
  it('works with no car', () => {
    const { data, form } = fill(EMPTY, { ...formForCar(EMPTY, null), tankSize: '16', level: '4' })
    expect(data.fillUps[0]).toMatchObject({ carId: null, carName: 'No car' })
    expect(form.tankEthanol).toBe('30')
  })
})

describe('saved data', () => {
  it('survives a round trip', () => {
    const data = saveCar(EMPTY, wagon)
    expect(parseSaved(JSON.stringify(data))).toEqual(data)
  })
  it.each([null, '', '{bad', '5', '{"version":99}'])('falls back to empty for %j', (t) => {
    expect(parseSaved(t)).toEqual(EMPTY)
  })
  it('keeps cars saved before the theme setting existed, and ignores unknown themes', () => {
    const { theme: _, ...older } = saveCar(EMPTY, wagon)
    expect(parseSaved(JSON.stringify(older))).toEqual({ ...older, theme: 'auto' })
    expect(parseSaved(JSON.stringify({ ...older, theme: 'dark' })).theme).toBe('dark')
    expect(parseSaved(JSON.stringify({ ...older, theme: 'pink' })).theme).toBe('auto')
  })
  it('drops damaged items but keeps good ones', () => {
    const text = JSON.stringify({ version: 1, cars: [wagon, { id: 'x' }], lastCarId: 'gone', fillUps: [{ id: 'y' }] })
    expect(parseSaved(text)).toEqual({ ...EMPTY, cars: [wagon] })
  })
})
