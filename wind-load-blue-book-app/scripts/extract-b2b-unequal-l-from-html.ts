import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  parseBlueBookTable,
  type ColumnMap,
  type DesignationBuildInput,
  type SectionBase,
} from './parse-bluebook-table.ts'
import { normalizeIdPart, normalizeSizeText, normalizeThicknessText, parseHxB, parseNumber } from './extractor-helpers.ts'

interface B2BUnequalLSection extends SectionBase {
  category: 'L-B2B'
  h_mm: number | null
  b_mm: number | null
  t_mm: number | null
  projectedMajor_m: number | null
  projectedMinor_m_s0: number | null
  projectedMinor_m_s8: number | null
  projectedMinor_m_s10: number | null
  projectedMinor_m_s12: number | null
  projectedMinor_m_s15: number | null
}

const htmlPath = path.resolve(
  'data-source',
  'Back-to-Back Unequal L Section properties - Dimensions & properties - Blue Book - Steel for Life.html',
)
const outputPath = path.resolve('src', 'data', 'b2b-unequal-l.json')

const columnMap = {
  0: 'totalMassPerM_kg',
  1: 'ny_cm',
  2: 'totalArea_cm2',
  3: 'Ix_cm4',
  4: 'rx_cm',
  5: 'Welx_cm3',
  6: 'ry_s0_cm',
  7: 'ry_s8_cm',
  8: 'ry_s10_cm',
  9: 'ry_s12_cm',
  10: 'ry_s15_cm',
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
    id: `L_B2B_${normalizeIdPart(designationCore)}`,
    designation: `${designationCore} L-B2B`,
    h_mm: dims.h_mm,
    b_mm: dims.b_mm,
    t_mm,
  }
}

function postProcess(section: B2BUnequalLSection): void {
  const h = section.h_mm
  const b = section.b_mm
  section.projectedMajor_m = h != null ? h / 1000 : null
  section.projectedMinor_m_s0 = b != null ? (2 * b + 0) / 1000 : null
  section.projectedMinor_m_s8 = b != null ? (2 * b + 8) / 1000 : null
  section.projectedMinor_m_s10 = b != null ? (2 * b + 10) / 1000 : null
  section.projectedMinor_m_s12 = b != null ? (2 * b + 12) / 1000 : null
  section.projectedMinor_m_s15 = b != null ? (2 * b + 15) / 1000 : null
}

const sections = parseBlueBookTable<B2BUnequalLSection>({
  htmlPath,
  category: 'L-B2B',
  buildDesignation,
  columnMap,
  postProcess,
  expectedHeaderTokensByIndex: {
    0: 'kg/m',
    2: 'cm2',
    3: 'cm4',
    6: '0',
    10: '15',
  },
})

writeFileSync(outputPath, JSON.stringify(sections, null, 2))
console.log(`Wrote ${sections.length} Back-to-Back Unequal L sections to ${outputPath}`)
