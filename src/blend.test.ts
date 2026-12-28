import { describe, expect, it } from 'vitest'
import { blendOctane, estimateTankOctane, mixBlend, targetBlend, type TargetInput } from './blend'

const base: TargetInput = {
  tankGallons: 4,
  tankEthanol: 0.1,
  tankOctane: 93,
  finalGallons: 16,
  targetEthanol: 0.3,
  gasEthanol: 0.1,
  gasOctane: 93,
  e85Ethanol: 0.8,
}

const near = (actual: number, expected: number) =>
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(0.01)

function solve(over: Partial<TargetInput>) {
  const r = targetBlend({ ...base, ...over })
  if (!r.ok) throw new Error(`expected a result, got ${r.reason}`)
  return r
}

describe('target mode: spec table', () => {
  const cases: [string, Partial<TargetInput>, number, number, number, number, string][] = [
    ['empty tank', { tankGallons: 0, finalGallons: 10 }, 2.857, 7.143, 30, 95.17, 'exact'],
    ['quarter tank', {}, 4.571, 7.429, 30, 95.17, 'exact'],
    ['already blended', { tankGallons: 8, tankEthanol: 0.3, tankOctane: 95.2 }, 2.286, 5.714, 30, 95.18, 'exact'],
    ['target too high', { tankGallons: 12, targetEthanol: 0.5 }, 4, 0, 27.5, 94.94, 'too-high'],
    ['target too low', { tankGallons: 8, tankEthanol: 0.6, tankOctane: 97, targetEthanol: 0.2 }, 0, 8, 35, 95.48, 'too-low'],
    ['weaker E85', { e85Ethanol: 0.7 }, 5.333, 6.667, 30, 94.95, 'exact'],
  ]
  it.each(cases)('%s', (_name, over, e85, gas, ethanolPct, octane, status) => {
    const r = solve(over)
    near(r.e85Gallons, e85)
    near(r.gasGallons, gas)
    near(r.ethanol * 100, ethanolPct)
    near(r.octane, octane)
    expect(r.status).toBe(status)
  })
})

describe('target mode: edge cases', () => {
  it('has nothing to add to a full tank', () => {
    const r = solve({ tankGallons: 16 })
    expect(r).toMatchObject({ status: 'full', e85Gallons: 0, gasGallons: 0 })
    near(r.ethanol, 0.1)
    near(r.octane, 93)
  })

  it('never suggests removing fuel when the tank is above the fill level', () => {
    const r = solve({ tankGallons: 12, finalGallons: 8 })
    expect(r).toMatchObject({ status: 'full', e85Gallons: 0, gasGallons: 0, totalGallons: 12 })
  })

  it('adds nothing to an empty tank filled to zero, without NaN', () => {
    expect(targetBlend({ ...base, tankGallons: 0, finalGallons: 0 })).toEqual({ ok: false, reason: 'no-fuel' })
  })

  it('handles E85 and pump gas with the same ethanol %', () => {
    const r = solve({ gasEthanol: 0.1, e85Ethanol: 0.1 })
    expect(r).toMatchObject({ status: 'same-fuels', e85Gallons: 0, gasGallons: 12 })
    near(r.ethanol, 0.1)
  })

  it('picks the closest end when "E85" is weaker than the pump gas', () => {
    const r = solve({ gasEthanol: 0.3, e85Ethanol: 0.1, targetEthanol: 0.5 })
    expect(r).toMatchObject({ status: 'too-high', e85Gallons: 0, gasGallons: 12 })
  })

  it('treats a target exactly at the limit as reachable', () => {
    const r = solve({ tankGallons: 12, targetEthanol: 0.275 })
    expect(r.status).toBe('exact')
    near(r.e85Gallons, 4)
  })

  it('handles 100% ethanol everywhere', () => {
    const r = solve({ tankEthanol: 1, gasEthanol: 1, e85Ethanol: 1, targetEthanol: 1 })
    near(r.ethanol, 1)
    near(r.octane, 99.5)
  })

  it('handles pure ethanol in just one of the fuels', () => {
    const r = solve({ e85Ethanol: 1 })
    near(r.ethanol, 0.3)
    expect(Number.isFinite(r.octane)).toBe(true)
  })
})

describe('mix mode', () => {
  const mix = {
    tankGallons: 4, tankEthanol: 0.1, tankOctane: 93,
    gasGallons: 8, gasEthanol: 0.1, gasOctane: 93,
    e85Gallons: 4, e85Ethanol: 0.8,
  }
  it('matches the spec case', () => {
    const r = mixBlend(mix)
    if (!r.ok) throw new Error(r.reason)
    near(r.totalGallons, 16)
    near(r.ethanol, 0.275)
    near(r.octane, 94.94)
  })
  it('returns the tank fuel unchanged when nothing is added', () => {
    const r = mixBlend({ ...mix, gasGallons: 0, e85Gallons: 0 })
    if (!r.ok) throw new Error(r.reason)
    near(r.ethanol, 0.1)
    near(r.octane, 93)
  })
  it('reports no fuel for an empty tank with nothing added', () => {
    expect(mixBlend({ ...mix, tankGallons: 0, gasGallons: 0, e85Gallons: 0 })).toEqual({ ok: false, reason: 'no-fuel' })
  })
})

describe('invalid input', () => {
  const keys = Object.keys(base) as (keyof TargetInput)[]
  it.each(keys)('rejects a blank or impossible %s', (key) => {
    for (const bad of [NaN, Infinity, -1]) {
      expect(targetBlend({ ...base, [key]: bad })).toEqual({ ok: false, reason: 'invalid' })
    }
  })
  it('rejects ethanol above 100%', () => {
    expect(targetBlend({ ...base, e85Ethanol: 1.2 })).toEqual({ ok: false, reason: 'invalid' })
  })
})

describe('octane helpers', () => {
  it('keeps pump octane as printed for a single fuel', () => {
    near(blendOctane([{ gallons: 5, ethanol: 0.1, octane: 91 }]), 91)
  })
  it('gives E85 its assumed octane from 84 octane gasoline', () => {
    near(estimateTankOctane(0.8, { ethanol: 0.1, octane: 93 }, 0.8), 98.05)
  })
  it('returns pump octane when the tank matches pump gas', () => {
    near(estimateTankOctane(0.1, { ethanol: 0.1, octane: 93 }, 0.8), 93)
  })
  it('estimates an E30 tank the same as blending it', () => {
    near(estimateTankOctane(0.3, { ethanol: 0.1, octane: 93 }, 0.8), 95.17)
  })
  it('stays finite across the whole range', () => {
    for (let e = 0; e <= 1.0001; e += 0.05) {
      const v = estimateTankOctane(Math.min(e, 1), { ethanol: 0.1, octane: 93 }, 0.8)
      expect(v).toBeGreaterThan(80)
      expect(v).toBeLessThan(101)
    }
  })
})
