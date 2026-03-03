import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  parseBlueBookTable,
  type ColumnMap,
  type DesignationBuildInput,
  type SectionBase,
} from './parse-bluebook-table.ts'
import { normalizeIdPart, normalizeSizeText, normalizeThicknessText, parseHxB } from './extractor-helpers.ts'

interface TUCSection extends SectionBase {
  category: 'T-UC'
  h_mm: number | null
  b_mm: number | null
  projectedMajor_m: number | null
  projectedMinor_m: number | null
}

const htmlPath = path.resolve(
  'data-source',
  'T-UC Section properties - Dimensions & properties - Blue Book - Steel for Life.html',
)
const outputPath = path.resolve('src', 'data', 't-uc.json')

const columnMap = {
  0: 'sourceUCDesignation',
  1: 'massPerM_kg',
  2: 'b_mm',
  3: 'h_mm',
  4: 'tw_mm',
  5: 'tf_mm',
  6: 'r_mm',
  7: 'cw_over_tw',
  8: 'cf_over_tf',
  9: 'cy_cm',
  10: 'Ix_cm4',
  11: 'Iy_cm4',
  12: 'rx_cm',
  13: 'ry_cm',
  14: 'WelFlangeToe_cm3',
  15: 'WelToeToe_cm3',
  16: 'WelyToe_cm3',
  17: 'Wplx_cm3',
  18: 'Wply_cm3',
  19: 'monoSymmetry_psi',
  20: 'warpingConstant_Iw_cm6',
  21: 'torsionalConstant_It_cm4',
  22: 'area_cm2',
} satisfies ColumnMap

function buildDesignation({
  currentSizePrefix,
  thicknessText,
}: DesignationBuildInput): { id: string; designation: string; h_mm: number; b_mm: number } | null {
  const sizeText = normalizeSizeText(currentSizePrefix)
  const suffix = normalizeThicknessText(thicknessText || '')
  const dims = parseHxB(sizeText)
  if (!dims) return null
  const designationCore = `${sizeText}${suffix}`.replace(/\s+/g, '')
  return {
    id: `TUC_${normalizeIdPart(designationCore)}`,
    designation: `${sizeText}${suffix} T-UC`,
    h_mm: dims.h_mm,
    b_mm: dims.b_mm,
  }
}

function postProcess(section: TUCSection): void {
  section.projectedMajor_m = section.h_mm != null ? section.h_mm / 1000 : null
  section.projectedMinor_m = section.b_mm != null ? section.b_mm / 1000 : null
}

const sections = parseBlueBookTable<TUCSection>({
  htmlPath,
  category: 'T-UC',
  buildDesignation,
  columnMap,
  postProcess,
  expectedHeaderTokensByIndex: {
    0: 'kg/m',
    1: 'mm',
    9: 'cm4',
    19: 'cm6',
    21: 'cm2',
  },
})

writeFileSync(outputPath, JSON.stringify(sections, null, 2))
console.log(`Wrote ${sections.length} T-UC sections to ${outputPath}`)
