import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  parseBlueBookTable,
  type ColumnMap,
  type DesignationBuildInput,
  type SectionBase,
} from './parse-bluebook-table.ts'

interface UBSection extends SectionBase {
  category: 'UB'
  h_mm: number | null
  b_mm: number | null
  projectedMajor_m: number | null
  projectedMinor_m: number | null
}

const htmlPath = path.resolve(
  'data-source',
  'UB Section properties - Dimensions & properties - Blue Book - Steel for Life.html',
)

const outputPath = path.resolve('src', 'data', 'ub.json')

const ubColumnMap = {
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

function buildUBDesignation({
  currentSizePrefix,
  thicknessText,
}: DesignationBuildInput): { id: string; designation: string } | null {
  const thicknessPart = thicknessText || ''
  const designationCore = `${currentSizePrefix} ${thicknessPart}`
    .replace(/\s+/g, ' ')
    .replace(/\s*x\s*/g, ' x ')
    .trim()

  if (!designationCore) return null

  const designation = `${designationCore} UB`
  const id = `UB_${designationCore.replace(/\s+/g, '').replace(/×/g, 'x')}`
  return { id, designation }
}

function postProcessUB(section: UBSection): void {
  section.projectedMajor_m = section.h_mm != null ? section.h_mm / 1000 : null
  section.projectedMinor_m = section.b_mm != null ? section.b_mm / 1000 : null
}

const sections = parseBlueBookTable<UBSection>({
  htmlPath,
  category: 'UB',
  buildDesignation: buildUBDesignation,
  columnMap: ubColumnMap,
  postProcess: postProcessUB,
  expectedHeaderTokensByIndex: {
    0: 'kg/m',
    1: 'mm',
    14: 'cm4',
    18: 'cm3',
    26: 'cm2',
  },
})

writeFileSync(outputPath, JSON.stringify(sections, null, 2))

console.log(`Wrote ${sections.length} UB sections to ${outputPath}`)
