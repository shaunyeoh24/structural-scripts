import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  parseBlueBookTable,
  type ColumnMap,
  type DesignationBuildInput,
  type SectionBase,
} from './parse-bluebook-table.ts'
import { normalizeIdPart, normalizeSizeText, normalizeThicknessText, parseHxB, parseNumber } from './extractor-helpers.ts'

interface EqualLSection extends SectionBase {
  category: 'L'
  h_mm: number | null
  b_mm: number | null
  t_mm: number | null
  projectedMajor_m: number | null
  projectedMinor_m: number | null
}

const htmlPath = path.resolve(
  'data-source',
  'Equal L Section properties - Dimensions & properties - Blue Book - Steel for Life.html',
)
const outputPath = path.resolve('src', 'data', 'equal-l.json')

const columnMap = {
  0: 'massPerM_kg',
  1: 'r1_mm',
  2: 'r2_mm',
  3: 'c_cm',
  4: 'IxEqual_cm4',
  5: 'Iu_cm4',
  6: 'Iv_cm4',
  7: 'rxEqual_cm',
  8: 'ru_cm',
  9: 'rv_cm',
  10: 'WelEqual_cm3',
  11: 'torsionalConstant_It_cm4',
  12: 'phi_a',
  13: 'area_cm2',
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

function postProcess(section: EqualLSection): void {
  const h = section.h_mm
  const b = section.b_mm
  section.projectedMajor_m = h != null && b != null ? Math.max(h, b) / 1000 : null
  section.projectedMinor_m = h != null && b != null ? Math.min(h, b) / 1000 : null
}

const sections = parseBlueBookTable<EqualLSection>({
  htmlPath,
  category: 'L',
  buildDesignation,
  columnMap,
  postProcess,
  expectedHeaderTokensByIndex: {
    0: 'kg/m',
    1: 'mm',
    4: 'cm4',
    11: 'cm4',
    13: 'cm2',
  },
})

writeFileSync(outputPath, JSON.stringify(sections, null, 2))
console.log(`Wrote ${sections.length} Equal L sections to ${outputPath}`)
