import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  parseBlueBookTable,
  type ColumnMap,
  type DesignationBuildInput,
  type SectionBase,
} from './parse-bluebook-table.ts'

interface CHSHotSection extends SectionBase {
  category: 'CHS'
  d_mm: number | null
  t_mm: number | null
  projectedMajor_m: number | null
  projectedMinor_m: number | null
  source: 'HOT'
}

const htmlPath = path.resolve(
  'data-source',
  'Hot CHS Section properties - Dimensions & properties - Blue Book - Steel for Life.html',
)

const outputPath = path.resolve('src', 'data', 'chs-hot.json')

const chsColumnMap = {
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

function buildCHSHotDesignation({
  currentSizePrefix,
  thicknessText,
}: DesignationBuildInput):
  | { id: string; designation: string; d_mm: number; t_mm: number }
  | null {
  const thicknessPart = thicknessText || ''
  const designationCore = `${currentSizePrefix} ${thicknessPart}`
    .replace(/\s+/g, ' ')
    .replace(/\s*x\s*/g, ' x ')
    .trim()

  if (!designationCore) return null
  const d_mm = Number(currentSizePrefix)
  const t_mm = Number(thicknessPart)
  if (!Number.isFinite(d_mm) || !Number.isFinite(t_mm)) return null

  const designation = `${designationCore} CHS`
  const id = `CHS_${designationCore.replace(/\s+/g, '').replace(/×/g, 'x')}`
  return { id, designation, d_mm, t_mm }
}

function postProcessCHSHot(section: CHSHotSection): void {
  const diameter_m = section.d_mm != null ? section.d_mm / 1000 : null
  section.projectedMajor_m = diameter_m
  section.projectedMinor_m = diameter_m
  section.source = 'HOT'
}

const sections = parseBlueBookTable<CHSHotSection>({
  htmlPath,
  category: 'CHS',
  buildDesignation: buildCHSHotDesignation,
  columnMap: chsColumnMap,
  postProcess: postProcessCHSHot,
  expectedHeaderTokensByIndex: {
    0: 'kg/m',
    1: 'cm2',
    3: 'cm4',
    9: 'm2',
    10: 'm2',
  },
})

writeFileSync(outputPath, JSON.stringify(sections, null, 2))

console.log(`Wrote ${sections.length} CHS Hot sections to ${outputPath}`)
