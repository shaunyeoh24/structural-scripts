export type WindOrientation = 'MAJOR' | 'MINOR' | 'CUSTOM'

export interface WindSettings {
  V: number
  rho: number
  Cq: number
  projectedWidth: number
  useLoadFactor: boolean
  gammaF: number
  orientation: WindOrientation
  customProjectedWidth: number
}

export interface WindResults {
  dynamicPressurePa: number
  dynamicPressureKPa: number
  lineLoadKNPerM: number
  factoredLineLoadKNPerM: number | null
}

export function computeWindPressurePa(V: number, rho: number, Cq: number): number {
  if (V <= 0 || rho <= 0 || Cq <= 0) {
    return 0
  }
  return 0.5 * rho * V * V * Cq
}

export function computeWindResults(settings: WindSettings): WindResults {
  const { V, rho, Cq, projectedWidth, useLoadFactor, gammaF } = settings

  const dynamicPressurePa = computeWindPressurePa(V, rho, Cq)
  const dynamicPressureKPa = dynamicPressurePa / 1000

  const widthForLoad = projectedWidth > 0 ? projectedWidth : 0
  const lineLoadKNPerM = dynamicPressureKPa * widthForLoad

  const factoredLineLoadKNPerM =
    useLoadFactor && gammaF > 0 ? lineLoadKNPerM * gammaF : null

  return {
    dynamicPressurePa,
    dynamicPressureKPa,
    lineLoadKNPerM,
    factoredLineLoadKNPerM,
  }
}

