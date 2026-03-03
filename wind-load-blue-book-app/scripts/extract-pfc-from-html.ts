import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  parseBlueBookTable,
  type ColumnMap,
  type DesignationBuildInput,
  type SectionBase,
} from './parse-bluebook-table.ts'
import { normalizeIdPart, normalizeSizeText, normalizeThicknessText, parseHxB } from './extractor-helpers.ts'

interface PFCSection extends SectionBase {
  category: 'PFC'
  h_mm: number | null
  b_mm: number | null
  projectedMajor_m: number | null
  projectedMinor_m: number | null
}

const htmlPath = path.resolve(
  'data-source',
  'PFC Section properties - Dimensions & properties - Blue Book - Steel for Life.html',
)
const outputPath = path.resolve('src', 'data', 'pfc.json')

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
  9: 'e0_cm',
  10: 'endClearance_C_mm',
  11: 'notch_N_mm',
  12: 'notch_n_mm',
  13: 'surfaceAreaPerM_m2',
  14: 'surfaceAreaPerTonne_m2',
  15: 'Ix_cm4',
  16: 'Iy_cm4',
  17: 'ry_cm',
  18: 'rz_cm',
  19: 'Welx_cm3',
  20: 'Wely_cm3',
  21: 'Wplx_cm3',
  22: 'Wply_cm3',
  23: 'bucklingParameter_U',
  24: 'torsionalIndex_X',
  25: 'warpingConstant_Iw_dm6',
  26: 'torsionalConstant_It_cm4',
  27: 'area_cm2',
} satisfies ColumnMap

function buildDesignation({
  currentSizePrefix,
  thicknessText,
}: DesignationBuildInput): { id: string; designation: string; h_mm: number; b_mm: number } | null {
  const sizeText = normalizeSizeText(currentSizePrefix)
  const suffix = normalizeThicknessText(thicknessText || '')
  const designationCore = `${sizeText}${suffix}`.replace(/\s+/g, '')
  const dims = parseHxB(sizeText)
  if (!designationCore || !dims) return null

  return {
    id: `PFC_${normalizeIdPart(designationCore)}`,
    designation: `${sizeText}${suffix} PFC`,
    h_mm: dims.h_mm,
    b_mm: dims.b_mm,
  }
}

function postProcess(section: PFCSection): void {
  section.projectedMajor_m = section.h_mm != null ? section.h_mm / 1000 : null
  section.projectedMinor_m = section.b_mm != null ? section.b_mm / 1000 : null
}

const sections = parseBlueBookTable<PFCSection>({
  htmlPath,
  category: 'PFC',
  buildDesignation,
  columnMap,
  postProcess,
  expectedHeaderTokensByIndex: {
    0: 'kg/m',
    1: 'mm',
    9: 'cm',
    15: 'cm4',
    27: 'cm2',
  },
})

writeFileSync(outputPath, JSON.stringify(sections, null, 2))
console.log(`Wrote ${sections.length} PFC sections to ${outputPath}`)
