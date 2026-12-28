import { describe, expect, it } from 'vitest'
import { autoTankOctane, changeUnit, compute, DEFAULT_FORM, fmtBlend, parse, type FormState } from './form'

const form = (over: Partial<FormState> = {}): FormState => ({ ...DEFAULT_FORM, tankSize: '16', level: '4', ...over })

function result(mode: 'target' | 'mix', f: FormState) {
  const o = compute(mode, f)
  if (o.kind !== 'result') throw new Error(o.message)
  return o
}

describe('parse', () => {
  it('reads decimals, commas and partly typed numbers', () => {
    expect([parse('4.5'), parse('4,5'), parse('4.'), parse('.5'), parse(' 7 ')]).toEqual([4.5, 4.5, 4, 0.5, 7])
  })
  it.each(['', '.', 'abc', '-3', '1.2.3', '1e5', 'Infinity'])('rejects %j', (t) => expect(parse(t)).toBeNaN())
})

describe('compute', () => {
  it('fills to full by default', () => {
    const { blend, message } = result('target', form())
    expect(blend.e85Gallons).toBeCloseTo(4.571, 2)
    expect(blend.totalGallons).toBeCloseTo(16)
    expect(message).toBeUndefined()
  })
  it('reads levels as % of the tank', () => {
    const { blend } = result('target', form({ unit: '%', level: '25', fillFull: false, fillLevel: '75' }))
    expect(blend.totalGallons).toBeCloseTo(12)
  })
  it('works without a tank size when filling to a set number of gallons', () => {
    const { blend } = result('target', form({ tankSize: '', fillFull: false, fillLevel: '10' }))
    expect(blend.totalGallons).toBeCloseTo(10)
  })
  it('explains an unreachable target in plain words', () => {
    const o = result('target', form({ level: '12', target: '50' }))
    expect(o.warning).toBe(true)
    expect(o.message).toBe('Closest you can get is E27.5. There’s too much low-ethanol fuel in the tank.')
  })
  it('blames the pump fuel, not the tank, when the target is beyond it', () => {
    expect(result('target', form({ level: '0', target: '90' })).message).toContain('stronger than the fuel')
    expect(result('target', form({ level: '0', target: '5' })).message).toContain('weaker than the fuel')
  })
  it('warns when a mix overfills the tank', () => {
    const o = result('mix', form({ addGas: '10', addE85: '4' }))
    expect(o.message).toBe('That’s 2.0 gal more than your 16 gal tank holds.')
  })
  it('treats one blank mix amount as zero', () => {
    expect(result('mix', form({ addE85: '4' })).blend.totalGallons).toBeCloseTo(8)
  })
  it('never yields NaN or Infinity for blank, partial or wild text in any field', () => {
    const keys = Object.keys(DEFAULT_FORM).filter((k) => k !== 'unit' && k !== 'fillFull' && k !== 'lastBlend')
    for (const mode of ['target', 'mix'] as const)
      for (const unit of ['gal', '%'] as const)
        for (const fillFull of [true, false])
          for (const key of keys)
            for (const text of ['', '.', '0', '100', '101', '99999', 'x', '-1']) {
              const f = form({ unit, fillFull, fillLevel: '12', addGas: '2', addE85: '2', [key]: text })
              const o = compute(mode, f)
              if (o.kind === 'hint') expect(o.message).not.toMatch(/NaN|Infinity/)
              else {
                expect(Object.values(o.blend).every((v) => typeof v !== 'number' || Number.isFinite(v))).toBe(true)
                expect(o.message ?? '').not.toMatch(/NaN|Infinity/)
              }
            }
  })
})

describe('helpers', () => {
  it('estimates tank octane from ethanol until the user types one', () => {
    expect(autoTankOctane(form())).toBeCloseTo(93)
    expect(autoTankOctane(form({ tankEthanol: '60' }))).toBeGreaterThan(95)
    const auto = result('target', form({ tankEthanol: '60' })).blend.octane
    const typed = result('target', form({ tankEthanol: '60', tankOctane: '93' })).blend.octane
    expect(auto).toBeGreaterThan(typed)
  })
  it('converts typed levels when the unit changes', () => {
    expect(changeUnit(form(), '%').level).toBe('25')
    expect(changeUnit(changeUnit(form(), '%'), 'gal').level).toBe('4')
  })
  it('goes back to full when a fill level can’t be converted', () => {
    expect(changeUnit(form({ tankSize: '', fillFull: false, fillLevel: '10' }), '%').fillFull).toBe(true)
    expect(changeUnit(form({ fillFull: false, fillLevel: '8' }), '%')).toMatchObject({ fillFull: false, fillLevel: '50' })
  })
  it('names blends without trailing zeros', () => {
    expect([fmtBlend(0.3), fmtBlend(0.275)]).toEqual(['E30', 'E27.5'])
  })
})
