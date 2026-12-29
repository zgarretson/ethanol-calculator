import { describe, expect, it } from 'vitest'
import { fuelRange, gallonMarks, gaugeMarks, percentFull, PERCENT_FULL, textAt, thumbAt, trackMax } from './slider'

describe('sliders', () => {
  const odd = fuelRange(13.2)!
  it('can always reach exactly full, even for odd tank sizes', () => {
    expect(trackMax(odd)).toBe(13.5)
    expect(textAt(13.5, odd)).toBe('13.2')
    expect(thumbAt('13.2', odd)).toBe(13.5)
    expect(trackMax(fuelRange(16)!)).toBe(16)
  })
  it('follows typed text and copes with blank, invalid or oversized numbers', () => {
    expect([thumbAt('4', odd), thumbAt('', odd), thumbAt('x', odd), thumbAt('99', odd)]).toEqual([4, 0, 0, 13.5])
  })
  it('has no fuel slider without a tank size', () => {
    expect([fuelRange(NaN), fuelRange(0), fuelRange(-1)]).toEqual([undefined, undefined, undefined])
  })
  it('marks gallons across the tank, in gallons or percent', () => {
    const marks = gallonMarks(16, fuelRange(16)!)
    expect(marks.map((m) => m.label)).toEqual(['0', '2', '4', '6', '8', '10', '12', '14', '16'])
    expect([marks[0]!.at, marks[4]!.at, marks[8]!.at]).toEqual([0, 0.5, 1])
    expect(gallonMarks(16, PERCENT_FULL)).toEqual(marks)
    expect(gallonMarks(NaN, PERCENT_FULL)).toEqual([])
  })
  it('never crowds the gallon marks, whatever the tank size', () => {
    for (const size of [0.3, 1, 3.7, 7, 12, 13.2, 18.5, 26, 40, 100, 250]) {
      const marks = gallonMarks(size, fuelRange(size)!)
      expect(marks.length).toBeLessThanOrEqual(11)
      expect(marks.every((m) => m.at >= 0 && m.at <= 1)).toBe(true)
    }
  })
  it('reads like a fuel gauge', () => {
    expect(gaugeMarks(odd).map((m) => m.label)).toEqual(['E', '1/2', 'F'])
    expect([gaugeMarks(odd)[0]!.at, gaugeMarks(odd)[2]!.at]).toEqual([0, 1])
    expect([percentFull(13.2, odd), percentFull(6.6, odd), percentFull(40, PERCENT_FULL)]).toEqual(['100%', '50%', '40%'])
  })
})
