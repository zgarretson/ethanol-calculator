/**
 * All fuel math lives here. No UI code, no rounding.
 * Ethanol values are volume fractions (0 to 1). Octane is US pump octane, (R+M)/2.
 */

/** Moles in a gallon of ethanol relative to a gallon of gasoline. */
export const MOLAR_RATIO = 2.43
export const ETHANOL_OCTANE = 99.5
/** Assumed octane of the gasoline portion of E85. */
export const E85_GASOLINE_OCTANE = 84

const EPSILON = 1e-9

export type Failure = { ok: false; reason: 'invalid' | 'no-fuel' }

export type TargetStatus = 'exact' | 'too-high' | 'too-low' | 'full' | 'same-fuels'

export interface Blend {
  ok: true
  gasGallons: number
  e85Gallons: number
  totalGallons: number
  ethanol: number
  octane: number
}

export interface MixInput {
  tankGallons: number
  tankEthanol: number
  tankOctane: number
  gasGallons: number
  gasEthanol: number
  gasOctane: number
  e85Gallons: number
  e85Ethanol: number
}

export interface TargetInput {
  tankGallons: number
  tankEthanol: number
  tankOctane: number
  finalGallons: number
  targetEthanol: number
  gasEthanol: number
  gasOctane: number
  e85Ethanol: number
}

interface Fuel {
  gallons: number
  ethanol: number
  /** Octane of the whole fuel, or of only its gasoline portion. */
  octane?: number
  gasolineOctane?: number
}

const isAmount = (n: number) => Number.isFinite(n) && n >= 0
const isFraction = (n: number) => isAmount(n) && n <= 1
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))

/** Share of the fuel's molecules that are ethanol. */
function molarFraction(ethanol: number): number {
  return (MOLAR_RATIO * ethanol) / (MOLAR_RATIO * ethanol + (1 - ethanol))
}

/** Octane of the gasoline portion alone. Only valid when ethanol < 1. */
function gasolineBase(octane: number, ethanol: number): number {
  const x = molarFraction(ethanol)
  return (octane - x * ETHANOL_OCTANE) / (1 - x)
}

/** Octane of a gasoline portion once ethanol is added to it. */
function withEthanol(gasolineOctane: number, ethanol: number): number {
  const x = molarFraction(ethanol)
  return (1 - x) * gasolineOctane + x * ETHANOL_OCTANE
}

export function blendOctane(fuels: Fuel[]): number {
  let gallons = 0
  let ethanolGallons = 0
  let gasoline = 0
  let weighted = 0
  for (const f of fuels) {
    const portion = f.gallons * (1 - f.ethanol)
    gallons += f.gallons
    ethanolGallons += f.gallons * f.ethanol
    // Pure ethanol has no gasoline portion, so it has no base octane to average.
    if (portion <= 0) continue
    gasoline += portion
    weighted += portion * (f.gasolineOctane ?? gasolineBase(f.octane ?? NaN, f.ethanol))
  }
  if (gasoline <= 0) return ETHANOL_OCTANE
  return withEthanol(weighted / gasoline, clamp(ethanolGallons / gallons, 0, 1))
}

/**
 * Likely octane of tank fuel when the user only knows its ethanol %:
 * assumes it was made from the same pump gas and E85.
 */
export function estimateTankOctane(
  ethanol: number,
  gas: { ethanol: number; octane: number },
  e85Ethanol: number,
): number {
  if (ethanol >= 1) return ETHANOL_OCTANE
  const spread = e85Ethanol - gas.ethanol
  const share = spread > EPSILON ? clamp((ethanol - gas.ethanol) / spread, 0, 1) : 0
  const gasPortion = (1 - share) * (1 - gas.ethanol)
  const e85Portion = share * (1 - e85Ethanol)
  const total = gasPortion + e85Portion
  if (total <= 0) return withEthanol(E85_GASOLINE_OCTANE, ethanol)
  const gasBase = gasPortion > 0 ? gasolineBase(gas.octane, gas.ethanol) : 0
  return withEthanol((gasPortion * gasBase + e85Portion * E85_GASOLINE_OCTANE) / total, ethanol)
}

/** "What will I get?" */
export function mixBlend(i: MixInput): Blend | Failure {
  const valid =
    [i.tankGallons, i.gasGallons, i.e85Gallons, i.tankOctane, i.gasOctane].every(isAmount) &&
    [i.tankEthanol, i.gasEthanol, i.e85Ethanol].every(isFraction)
  if (!valid) return { ok: false, reason: 'invalid' }

  const totalGallons = i.tankGallons + i.gasGallons + i.e85Gallons
  if (totalGallons <= 0) return { ok: false, reason: 'no-fuel' }

  const ethanolGallons =
    i.tankGallons * i.tankEthanol + i.gasGallons * i.gasEthanol + i.e85Gallons * i.e85Ethanol
  return {
    ok: true,
    gasGallons: i.gasGallons,
    e85Gallons: i.e85Gallons,
    totalGallons,
    ethanol: ethanolGallons / totalGallons,
    octane: blendOctane([
      { gallons: i.tankGallons, ethanol: i.tankEthanol, octane: i.tankOctane },
      { gallons: i.gasGallons, ethanol: i.gasEthanol, octane: i.gasOctane },
      { gallons: i.e85Gallons, ethanol: i.e85Ethanol, gasolineOctane: E85_GASOLINE_OCTANE },
    ]),
  }
}

/** "What do I add?" */
export function targetBlend(i: TargetInput): (Blend & { status: TargetStatus }) | Failure {
  const valid =
    [i.tankGallons, i.finalGallons, i.tankOctane, i.gasOctane].every(isAmount) &&
    [i.tankEthanol, i.targetEthanol, i.gasEthanol, i.e85Ethanol].every(isFraction)
  if (!valid) return { ok: false, reason: 'invalid' }

  const finish = (e85Gallons: number, gasGallons: number, status: TargetStatus) => {
    const blend = mixBlend({ ...i, e85Gallons, gasGallons })
    return blend.ok ? { ...blend, status } : blend
  }

  const toAdd = i.finalGallons - i.tankGallons
  if (toAdd <= EPSILON) return finish(0, 0, 'full')

  const spread = i.e85Ethanol - i.gasEthanol
  if (Math.abs(spread) <= EPSILON) return finish(0, toAdd, 'same-fuels')

  const exact =
    (i.targetEthanol * i.finalGallons - i.tankEthanol * i.tankGallons - i.gasEthanol * toAdd) / spread
  const e85Gallons = clamp(exact, 0, toAdd)
  const gasGallons = toAdd - e85Gallons

  if (Math.abs(exact - e85Gallons) <= EPSILON) return finish(e85Gallons, gasGallons, 'exact')
  // Past the E85 end means "too high", unless the "E85" is the weaker fuel.
  const wantsMoreE85 = exact > e85Gallons
  return finish(e85Gallons, gasGallons, wantsMoreE85 === spread > 0 ? 'too-high' : 'too-low')
}
