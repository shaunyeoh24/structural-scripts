import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  parseBlueBookTable,
  type ColumnMap,
  type DesignationBuildInput,
  type SectionBase,
} from './parse-bluebook-table.ts'
import { normalizeIdPart, normalizeSizeText, normalizeThicknessText, parseHxB, parseNumber } from './extractor-helpers.ts'

interface SHSColdSection extends SectionBase {
  category: 'SHS'
  h_mm: number | null
  b_mm: number | null
  t_mm: number | null
  projectedMajor_m: number | null
  projectedMinor_m: number | null
  source: 'COLD'
}

const htmlPath = path.resolve(
  'data-source',
  'Cold SHS Section properties - Dimensions & properties - Blue Book - Steel for Life.html',
)
const outputPath = path.resolve('src', 'data', 'shs-cold.json')

const columnMap = {
  0: 'massPerM_kg',
  1: 'area_cm2',
  2: 'c_over_t',
  3: 'secondMomentOfArea_I_cm4',
  4: 'radiusOfGyration_i_cm',
  5: 'elasticModulus_Wel_cm3',
  6: 'plasticModulus_Wpl_cm3',
  7: 'torsionalConstant_It_cm4',
  8: 'torsionalConstant_Wt_cm3',
  9: 'surfaceAreaPerM_m2',
  10: 'surfaceAreaPerTonne_m2',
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
    id: `SHS_${normalizeIdPart(designationCore)}`,
    designation: `${designationCore} SHS`,
    h_mm: dims.h_mm,
    b_mm: dims.h_mm,
    t_mm,
  }
}

function postProcess(section: SHSColdSection): void {
  const h = section.h_mm
  section.projectedMajor_m = h != null ? h / 1000 : null
  section.projectedMinor_m = h != null ? h / 1000 : null
  section.source = 'COLD'
}

const sections = parseBlueBookTable<SHSColdSection>({
  htmlPath,
  category: 'SHS',
  buildDesignation,
  columnMap,
  postProcess,
  expectedHeaderTokensByIndex: {
    0: 'kg/m',
    1: 'cm2',
    3: 'cm4',
    9: 'm2',
  },
})

writeFileSync(outputPath, JSON.stringify(sections, null, 2))
console.log(`Wrote ${sections.length} SHS Cold sections to ${outputPath}`)
