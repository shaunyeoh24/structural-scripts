import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  parseBlueBookTable,
  type ColumnMap,
  type DesignationBuildInput,
  type SectionBase,
} from './parse-bluebook-table.ts'
import { normalizeIdPart, normalizeSizeText, normalizeThicknessText, parseHxB, parseNumber } from './extractor-helpers.ts'

interface UnequalLSection extends SectionBase {
  category: 'L'
  h_mm: number | null
  b_mm: number | null
  t_mm: number | null
  projectedMajor_m: number | null
  projectedMinor_m: number | null
}

const htmlPath = path.resolve(
  'data-source',
  'Unequal L Section properties - Dimensions & properties - Blue Book - Steel for Life.html',
)
const outputPath = path.resolve('src', 'data', 'unequal-l.json')

const columnMap = {
  0: 'massPerM_kg',
  1: 'r1_mm',
  2: 'r2_mm',
  3: 'cy_cm',
  4: 'cz_cm',
  5: 'Ix_cm4',
  6: 'Iy_cm4',
  7: 'Iu_cm4',
  8: 'Iv_cm4',
  9: 'rx_cm',
  10: 'ry_cm',
  11: 'ru_cm',
  12: 'rv_cm',
  13: 'Welx_cm3',
  14: 'Wely_cm3',
  15: 'tanAlpha',
  16: 'torsionalConstant_It_cm4',
  17: 'phi_a_min',
  18: 'phi_a_max',
  19: 'psi_a',
  20: 'area_cm2',
} satisfies ColumnMap

function buildDesignation({
  currentSizePrefix,
  thicknessText,
}: DesignationBuildInput): { id: string; designation: string; h_mm: number; b_mm: number; t_mm: number } | null {
  const sizeText = normalizeSizeText(currentSizePrefix)
  const thickness = normalizeThicknessText(thicknessText || '')
  const dims = parseHxB(sizeText)
  const t_mm = parseNumber(thickness)
  if (!dims || t_mm == null) return null
  const designationCore = `${sizeText} x ${thickness}`.replace(/\s+/g, ' ').trim()
  return {
    id: `L_${normalizeIdPart(designationCore)}`,
    designation: `${designationCore} L`,
    h_mm: dims.h_mm,
    b_mm: dims.b_mm,
    t_mm,
  }
}

function postProcess(section: UnequalLSection): void {
  const h = section.h_mm
  const b = section.b_mm
  section.projectedMajor_m = h != null && b != null ? Math.max(h, b) / 1000 : null
  section.projectedMinor_m = h != null && b != null ? Math.min(h, b) / 1000 : null
}

const sections = parseBlueBookTable<UnequalLSection>({
  htmlPath,
  category: 'L',
  buildDesignation,
  columnMap,
  postProcess,
  expectedHeaderTokensByIndex: {
    0: 'kg/m',
    1: 'mm',
    5: 'cm4',
    16: 'cm4',
    20: 'cm2',
  },
})

writeFileSync(outputPath, JSON.stringify(sections, null, 2))
console.log(`Wrote ${sections.length} Unequal L sections to ${outputPath}`)
