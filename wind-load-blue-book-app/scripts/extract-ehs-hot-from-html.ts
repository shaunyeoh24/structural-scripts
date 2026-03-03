import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  parseBlueBookTable,
  type ColumnMap,
  type DesignationBuildInput,
  type SectionBase,
} from './parse-bluebook-table.ts'
import { normalizeIdPart, normalizeSizeText, normalizeThicknessText, parseHxB, parseNumber } from './extractor-helpers.ts'

interface EHSHotSection extends SectionBase {
  category: 'EHS'
  h_mm: number | null
  b_mm: number | null
  t_mm: number | null
  projectedMajor_m: number | null
  projectedMinor_m: number | null
  source: 'HOT'
}

const htmlPath = path.resolve(
  'data-source',
  'Hot EHS Section properties - Dimensions & properties - Blue Book - Steel for Life.html',
)
const outputPath = path.resolve('src', 'data', 'ehs-hot.json')

const columnMap = {
  0: 'massPerM_kg',
  1: 'area_cm2',
  2: 'Ix_cm4',
  3: 'Iy_cm4',
  4: 'rx_cm',
  5: 'ry_cm',
  6: 'Welx_cm3',
  7: 'Wely_cm3',
  8: 'Wplx_cm3',
  9: 'Wply_cm3',
  10: 'torsionalConstant_It_cm4',
  11: 'torsionalConstant_Wt_cm3',
  12: 'surfaceAreaPerM_m2',
  13: 'surfaceAreaPerTonne_m2',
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
    id: `EHS_${normalizeIdPart(designationCore)}`,
    designation: `${designationCore} EHS`,
    h_mm: dims.h_mm,
    b_mm: dims.b_mm,
    t_mm,
  }
}

function postProcess(section: EHSHotSection): void {
  const h = section.h_mm
  const b = section.b_mm
  section.projectedMajor_m = h != null && b != null ? Math.max(h, b) / 1000 : null
  section.projectedMinor_m = h != null && b != null ? Math.min(h, b) / 1000 : null
  section.source = 'HOT'
}

const sections = parseBlueBookTable<EHSHotSection>({
  htmlPath,
  category: 'EHS',
  buildDesignation,
  columnMap,
  postProcess,
  expectedHeaderTokensByIndex: {
    0: 'kg/m',
    1: 'cm2',
    2: 'cm4',
    6: 'cm3',
    12: 'm2',
  },
})

writeFileSync(outputPath, JSON.stringify(sections, null, 2))
console.log(`Wrote ${sections.length} EHS Hot sections to ${outputPath}`)
