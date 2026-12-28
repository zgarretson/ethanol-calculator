/** Turns what the user typed into calculator inputs, results and plain-language messages. */
import { estimateTankOctane, mixBlend, targetBlend, type Blend, type TargetStatus } from './blend'

export type Mode = 'target' | 'mix'
export type Unit = 'gal' | '%'

/** Every field is the raw text in its box, so half-typed numbers are never lost. */
export interface FormState {
  tankSize: string
  unit: Unit
  level: string
  tankEthanol: string
  /** Blank means "estimate it for me". */
  tankOctane: string
  fillFull: boolean
  fillLevel: string
  target: string
  gasOctane: string
  gasEthanol: string
  e85Ethanol: string
  addGas: string
  addE85: string
  /** Unrounded blend from the last fill-up. Used while the tank boxes still show it. */
  lastBlend: { ethanol: number; octane: number } | null
}

export const DEFAULT_FORM: FormState = {
  tankSize: '',
  unit: 'gal',
  level: '',
  tankEthanol: '10',
  tankOctane: '',
  fillFull: true,
  fillLevel: '',
  target: '30',
  gasOctane: '93',
  gasEthanol: '10',
  e85Ethanol: '80',
  addGas: '',
  addE85: '',
  lastBlend: null,
}

export type Outcome =
  | { kind: 'hint'; message: string }
  | { kind: 'result'; blend: Blend; message?: string; warning?: boolean }

/** Blank or malformed text becomes NaN. Accepts a decimal comma. */
export function parse(text: string): number {
  const t = text.trim().replace(',', '.')
  return /^(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN
}

export const fmtGallons = (n: number) => n.toFixed(1)
export const fmtPercent = (fraction: number) => (fraction * 100).toFixed(1)
export const fmtOctane = (n: number) => n.toFixed(0)
/** 0.275 -> "E27.5", 0.3 -> "E30" */
export const fmtBlend = (fraction: number) => `E${percentText(fraction)}`

export const isPercent = (n: number) => n >= 0 && n <= 100
export const isOctane = (n: number) => n >= 70 && n <= 120

/** Text for an ethanol box: at most one decimal, no trailing zero. */
export const percentText = (fraction: number) => String(Number(fmtPercent(fraction)))

/** True until the user changes the ethanol % that came from the last fill-up. */
export const isCarriedOver = (f: FormState) =>
  f.lastBlend !== null && f.tankEthanol.trim() === percentText(f.lastBlend.ethanol)

/** Octane used for the tank when the user has not typed one. NaN if it can't be estimated yet. */
export function autoTankOctane(f: FormState): number {
  if (f.lastBlend && isCarriedOver(f)) return f.lastBlend.octane
  const tank = parse(f.tankEthanol)
  const gas = parse(f.gasEthanol)
  const e85 = parse(f.e85Ethanol)
  const octane = parse(f.gasOctane)
  if (![tank, gas, e85].every(isPercent) || !isOctane(octane)) return NaN
  return estimateTankOctane(tank / 100, { ethanol: gas / 100, octane }, e85 / 100)
}

/** Switch between gallons and %, converting typed values when the tank size is known. */
export function changeUnit(f: FormState, unit: Unit): FormState {
  if (unit === f.unit) return f
  const size = parse(f.tankSize)
  const convert = (text: string) => {
    const n = parse(text)
    if (!(size > 0) || Number.isNaN(n)) return ''
    return String(Number((unit === '%' ? (n / size) * 100 : (n / 100) * size).toFixed(2)))
  }
  const fillLevel = convert(f.fillLevel)
  // A blank fill level means full.
  return { ...f, unit, level: convert(f.level), fillLevel, fillFull: f.fillFull || fillLevel === '' }
}

const hint = (message: string): Outcome => ({ kind: 'hint', message })

export function compute(mode: Mode, f: FormState): Outcome {
  const size = parse(f.tankSize)
  const hasSize = size > 0
  if (f.tankSize.trim() && !hasSize) return hint('Check the tank size.')

  const needsSize = f.unit === '%' || (mode === 'target' && f.fillFull)
  if (needsSize && !hasSize) return hint('Enter your tank size to start.')

  const toGallons = (text: string) => (f.unit === '%' ? (parse(text) / 100) * size : parse(text))

  const tankGallons = toGallons(f.level)
  if (Number.isNaN(tankGallons)) return hint('Enter the fuel in the tank now. Use 0 if it’s empty.')
  if (hasSize && tankGallons > size + 1e-9) return hint('That’s more fuel than the tank holds. Check the fuel level.')

  const tankEthanol = parse(f.tankEthanol)
  if (!isPercent(tankEthanol)) return hint('Enter the ethanol % in the tank, from 0 to 100.')
  const gasEthanol = parse(f.gasEthanol)
  if (!isPercent(gasEthanol)) return hint('Enter the pump gas ethanol %, from 0 to 100.')
  const e85Ethanol = parse(f.e85Ethanol)
  if (!isPercent(e85Ethanol)) return hint('Enter the E85 ethanol %, from 0 to 100.')
  const gasOctane = parse(f.gasOctane)
  if (!isOctane(gasOctane)) return hint('Enter a pump gas octane from 70 to 120.')
  const tankOctane = f.tankOctane.trim() ? parse(f.tankOctane) : autoTankOctane(f)
  if (f.tankOctane.trim() && !isOctane(tankOctane)) return hint('Enter a tank octane from 70 to 120.')

  const fuels = {
    tankGallons,
    tankEthanol: f.lastBlend && isCarriedOver(f) ? f.lastBlend.ethanol : tankEthanol / 100,
    tankOctane,
    gasEthanol: gasEthanol / 100,
    gasOctane,
    e85Ethanol: e85Ethanol / 100,
  }

  if (mode === 'mix') {
    if (!f.addGas.trim() && !f.addE85.trim()) return hint('Enter the gallons you’re adding.')
    // One blank box simply means none of that fuel.
    const gasGallons = f.addGas.trim() ? parse(f.addGas) : 0
    const e85Gallons = f.addE85.trim() ? parse(f.addE85) : 0
    if (Number.isNaN(gasGallons) || Number.isNaN(e85Gallons)) return hint('Check the gallons you’re adding.')
    const blend = mixBlend({ ...fuels, gasGallons, e85Gallons })
    if (!blend.ok) return hint('There’s no fuel to blend yet.')
    const over = hasSize ? blend.totalGallons - size : 0
    if (over > 0.05) {
      return {
        kind: 'result',
        blend,
        warning: true,
        message: `That’s ${fmtGallons(over)} gal more than your ${Number(size.toFixed(1))} gal tank holds.`,
      }
    }
    return { kind: 'result', blend }
  }

  const finalGallons = f.fillFull ? size : toGallons(f.fillLevel)
  if (Number.isNaN(finalGallons)) return hint('Enter the level you want to fill to.')
  if (hasSize && finalGallons > size + 1e-9) return hint('That fill level is more than the tank holds.')
  const target = parse(f.target)
  if (!isPercent(target)) return hint('Enter a target ethanol %, from 0 to 100.')

  const input = { ...fuels, finalGallons, targetEthanol: target / 100 }
  const blend = targetBlend(input)
  if (!blend.ok) return hint('There’s no fuel to blend yet.')
  return {
    kind: 'result',
    blend,
    warning: blend.status === 'too-high' || blend.status === 'too-low',
    message: explain(blend.status, blend, input),
  }
}

function explain(
  status: TargetStatus,
  blend: Blend,
  i: { targetEthanol: number; gasEthanol: number; e85Ethanol: number },
): string | undefined {
  const closest = `Closest you can get is ${fmtBlend(blend.ethanol)}.`
  const strongest = Math.max(i.gasEthanol, i.e85Ethanol)
  const weakest = Math.min(i.gasEthanol, i.e85Ethanol)
  switch (status) {
    case 'exact':
      return undefined
    case 'full':
      return 'Nothing to add. The tank is already at your fill level.'
    case 'same-fuels':
      return 'Your E85 and pump gas have the same ethanol %, so any split gives this blend.'
    case 'too-high':
      return i.targetEthanol > strongest
        ? `${closest} Your target is stronger than the fuel you’re adding.`
        : `${closest} There’s too much low-ethanol fuel in the tank.`
    case 'too-low':
      return i.targetEthanol < weakest
        ? `${closest} Your target is weaker than the fuel you’re adding.`
        : `${closest} There’s too much high-ethanol fuel in the tank.`
  }
}
