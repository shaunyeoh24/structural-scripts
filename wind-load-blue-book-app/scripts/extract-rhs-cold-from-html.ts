import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  parseBlueBookTable,
  type ColumnMap,
  type DesignationBuildInput,
  type SectionBase,
} from './parse-bluebook-table.ts'
import { normalizeIdPart, normalizeSizeText, normalizeThicknessText, parseHxB, parseNumber } from './extractor-helpers.ts'

interface RHSColdSection extends SectionBase {
  category: 'RHS'
  h_mm: number | null
  b_mm: number | null
  t_mm: number | null
  projectedMajor_m: number | null
  projectedMinor_m: number | null
  source: 'COLD'
}

const htmlPath = path.resolve(
  'data-source',
  'Cold RHS Section properties - Dimensions & properties - Blue Book - Steel for Life.html',
)
const outputPath = path.resolve('src', 'data', 'rhs-cold.json')

const columnMap = {
  0: 'massPerM_kg',
  1: 'area_cm2',
  2: 'cw_over_t',
  3: 'cf_over_t',
  4: 'Ix_cm4',
  5: 'Iy_cm4',
  6: 'rx_cm',
  7: 'ry_cm',
  8: 'Welx_cm3',
  9: 'Wely_cm3',
  10: 'Wplx_cm3',
  11: 'Wply_cm3',
  12: 'torsionalConstant_It_cm4',
  13: 'torsionalConstant_Wt_cm3',
  14: 'surfaceAreaPerM_m2',
  15: 'surfaceAreaPerTonne_m2',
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
    id: `RHS_${normalizeIdPart(designationCore)}`,
    designation: `${designationCore} RHS`,
    h_mm: dims.h_mm,
    b_mm: dims.b_mm,
    t_mm,
  }
}

function postProcess(section: RHSColdSection): void {
  const h = section.h_mm
  const b = section.b_mm
  section.projectedMajor_m = h != null && b != null ? Math.max(h, b) / 1000 : null
  section.projectedMinor_m = h != null && b != null ? Math.min(h, b) / 1000 : null
  section.source = 'COLD'
}

const sections = parseBlueBookTable<RHSColdSection>({
  htmlPath,
  category: 'RHS',
  buildDesignation,
  columnMap,
  postProcess,
  expectedHeaderTokensByIndex: {
    0: 'kg/m',
    1: 'cm2',
    4: 'cm4',
    8: 'cm3',
    14: 'm2',
  },
})

writeFileSync(outputPath, JSON.stringify(sections, null, 2))
console.log(`Wrote ${sections.length} RHS Cold sections to ${outputPath}`)
