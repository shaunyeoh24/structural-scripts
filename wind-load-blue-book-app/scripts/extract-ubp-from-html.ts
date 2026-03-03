import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  parseBlueBookTable,
  type ColumnMap,
  type DesignationBuildInput,
  type SectionBase,
} from './parse-bluebook-table.ts'
import { normalizeIdPart, normalizeSizeText, normalizeThicknessText } from './extractor-helpers.ts'

interface UBPSection extends SectionBase {
  category: 'UBP'
  h_mm: number | null
  b_mm: number | null
  projectedMajor_m: number | null
  projectedMinor_m: number | null
}

const htmlPath = path.resolve(
  'data-source',
  'UBP Section properties - Dimensions & properties - Blue Book - Steel for Life.html',
)
const outputPath = path.resolve('src', 'data', 'ubp.json')

const columnMap = {
  0: 'massPerM_kg',
  1: 'h_mm',
  2: 'b_mm',
  3: 'tw_mm',
  4: 'tf_mm',
  5: 'r_mm',
  6: 'depthBetweenFillets_d_mm',
  7: 'cw_over_tw',
  8: 'cf_over_tf',
  9: 'endClearance_C_mm',
  10: 'notch_N_mm',
  11: 'notch_n_mm',
  12: 'surfaceAreaPerM_m2',
  13: 'surfaceAreaPerTonne_m2',
  14: 'Ix_cm4',
  15: 'Iy_cm4',
  16: 'ry_cm',
  17: 'rz_cm',
  18: 'Welx_cm3',
  19: 'Wely_cm3',
  20: 'Wplx_cm3',
  21: 'Wply_cm3',
  22: 'bucklingParameter_U',
  23: 'torsionalIndex_X',
  24: 'warpingConstant_Iw_dm6',
  25: 'torsionalConstant_It_cm4',
  26: 'area_cm2',
} satisfies ColumnMap

function buildDesignation({
  currentSizePrefix,
  thicknessText,
}: DesignationBuildInput): { id: string; designation: string } | null {
  const sizeText = normalizeSizeText(currentSizePrefix)
  const thicknessTextNorm = normalizeThicknessText(thicknessText || '')
  const designationCore = `${sizeText} ${thicknessTextNorm}`.trim()
  if (!designationCore) return null
  return {
    id: `UBP_${normalizeIdPart(designationCore)}`,
    designation: `${designationCore} UBP`,
  }
}

function postProcess(section: UBPSection): void {
  section.projectedMajor_m = section.h_mm != null ? section.h_mm / 1000 : null
  section.projectedMinor_m = section.b_mm != null ? section.b_mm / 1000 : null
}

const sections = parseBlueBookTable<UBPSection>({
  htmlPath,
  category: 'UBP',
  buildDesignation,
  columnMap,
  postProcess,
  expectedHeaderTokensByIndex: {
    0: 'kg/m',
    1: 'mm',
    9: 'mm',
    14: 'cm4',
    26: 'cm2',
  },
})

writeFileSync(outputPath, JSON.stringify(sections, null, 2))
console.log(`Wrote ${sections.length} UBP sections to ${outputPath}`)
