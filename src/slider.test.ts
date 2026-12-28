import { describe, expect, it } from 'vitest'
import { fuelRange, numberScale, PERCENT_FULL, tankScale, targetRange, textAt, thumbAt, trackMax } from './slider'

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
  it('marks round numbers along the target slider', () => {
    const scale = numberScale(targetRange('10', '80'), '%')
    expect(scale.marks.map((m) => m.label)).toEqual(['10%', '20%', '30%', '40%', '50%', '60%', '70%', '80%'])
    expect([scale.marks[0]!.at, scale.marks[7]!.at]).toEqual([0, 1])
    expect(scale.format(27.5)).toBe('27.5%')
  })
  it('never crowds a scale, whatever the range', () => {
    for (const max of [0.3, 1, 3.7, 7, 12, 40, 100, 250]) {
      const { marks } = numberScale(fuelRange(max)!, ' gal')
      expect(marks.length).toBeLessThanOrEqual(8)
      expect(numberScale(fuelRange(max)!, ' gal', 5).marks.length).toBeLessThanOrEqual(6)
      expect(marks.every((m) => m.at >= 0 && m.at <= 1)).toBe(true)
    }
  })
  it('shows percent of the tank in quarters, in gallons or percent', () => {
    expect(tankScale(odd).marks.map((m) => m.label)).toEqual(['0%', '25%', '50%', '75%', '100%'])
    expect(tankScale(odd).marks[4]!.at).toBe(1)
    expect([tankScale(odd).format(13.2), tankScale(odd).format(6.6), tankScale(PERCENT_FULL).format(40)]).toEqual(['100%', '50%', '40%'])
  })
  it('limits the target to blends the two fuels can make', () => {
    expect(targetRange('10', '80')).toEqual({ min: 10, max: 80, step: 1 })
    expect(targetRange('', '80')).toEqual({ min: 0, max: 100, step: 1 })
    expect(targetRange('80', '80')).toEqual({ min: 0, max: 100, step: 1 })
  })
})
