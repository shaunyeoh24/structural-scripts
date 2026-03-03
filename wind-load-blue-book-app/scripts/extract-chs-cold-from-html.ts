import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  parseBlueBookTable,
  type ColumnMap,
  type DesignationBuildInput,
  type SectionBase,
} from './parse-bluebook-table.ts'
import { normalizeIdPart, normalizeSizeText, normalizeThicknessText, parseDiameter, parseNumber } from './extractor-helpers.ts'

interface CHSColdSection extends SectionBase {
  category: 'CHS'
  d_mm: number | null
  t_mm: number | null
  projectedMajor_m: number | null
  projectedMinor_m: number | null
  source: 'COLD'
}

const htmlPath = path.resolve(
  'data-source',
  'Cold CHS Section properties - Dimensions & properties - Blue Book - Steel for Life.html',
)
const outputPath = path.resolve('src', 'data', 'chs-cold.json')

const columnMap = {
  0: 'massPerM_kg',
  1: 'area_cm2',
  2: 'ratioForLocalBuckling_d_over_t',
  3: 'secondMomentOfArea_IT_cm4',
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
}: DesignationBuildInput): { id: string; designation: string; d_mm: number; t_mm: number } | null {
  const dText = normalizeSizeText(currentSizePrefix)
  const tText = normalizeThicknessText(thicknessText || '')
  const d_mm = parseDiameter(dText)
  const t_mm = parseNumber(tText)
  if (d_mm == null || t_mm == null) return null
  const designationCore = `${dText} ${tText}`.trim()
  return {
    id: `CHS_${normalizeIdPart(designationCore)}`,
    designation: `${designationCore} CHS`,
    d_mm,
    t_mm,
  }
}

function postProcess(section: CHSColdSection): void {
  const d_m = section.d_mm != null ? section.d_mm / 1000 : null
  section.projectedMajor_m = d_m
  section.projectedMinor_m = d_m
  section.source = 'COLD'
}

const sections = parseBlueBookTable<CHSColdSection>({
  htmlPath,
  category: 'CHS',
  buildDesignation,
  columnMap,
  postProcess,
  expectedHeaderTokensByIndex: {
    0: 'kg/m',
    1: 'cm2',
    3: 'cm4',
    9: 'm2',
    10: 'm2',
  },
})

writeFileSync(outputPath, JSON.stringify(sections, null, 2))
console.log(`Wrote ${sections.length} CHS Cold sections to ${outputPath}`)
