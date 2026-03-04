import ubSections from './ub.json'
import ucSections from './uc.json'
import ubpSections from './ubp.json'
import pfcSections from './pfc.json'
import shsColdSections from './shs-cold.json'
import rhsColdSections from './rhs-cold.json'
import rhsHotSections from './rhs-hot.json'
import chsColdSections from './chs-cold.json'
import chsHotSections from './chs-hot.json'

export type SectionCategoryId =
  | 'UB'
  | 'UC'
  | 'UBP'
  | 'PFC'
  | 'SHS'
  | 'RHS'
  | 'CHS'

export interface SectionCategory {
  id: SectionCategoryId
  label: string
}

export interface RawSection {
  id: string
  designation: string
  category: string
  source?: string
  h?: number
  b?: number
  d?: number
  h_mm?: number
  b_mm?: number
  d_mm?: number
  t_mm?: number
  massPerM_kg?: number
  t_f?: number
  t_w?: number
  t?: number
  area?: number
  massPerM?: number
  projectedMajor_m?: number
  projectedMinor_m?: number
}

export interface ProjectedWidths {
  major: number
  minor: number
}

export interface SteelSection extends RawSection {
  category: SectionCategoryId
  designationDisplay: string
  projectedWidths: ProjectedWidths
}

export const SECTION_CATEGORIES: SectionCategory[] = [
  { id: 'UB', label: 'Universal Beams (UB)' },
  { id: 'UC', label: 'Universal Columns (UC)' },
  { id: 'UBP', label: 'Universal Bearing Piles (UBP)'},
  { id: 'PFC', label: 'Parallel Flange Channels (PFC)' },
  { id: 'SHS', label: 'Square Hollow Sections (SHS)' },
  { id: 'RHS', label: 'Rectangular Hollow Sections (RHS)' },
  { id: 'CHS', label: 'Circular Hollow Sections (CHS)' },
]

const RAW_SECTIONS: RawSection[] = [
  ...ubSections,
  ...ucSections,
  ...ubpSections,
  ...pfcSections,
  ...shsColdSections,
  ...rhsColdSections,
  ...rhsHotSections,
  ...chsColdSections,
  ...chsHotSections,
]

function toMeters(value?: number): number {
  return value != null ? value / 1000 : 0
}

function normalizeSection(section: RawSection, index: number): RawSection {
  const fallbackId = `${section.category}_${index}`
  const sourceSuffix = section.source ? `_${section.source}` : ''
  return {
    ...section,
    id: `${section.id ?? fallbackId}${sourceSuffix}`,
  }
}

function toSectionCategoryId(value: string): SectionCategoryId | null {
  switch (value) {
    case 'UB':
    case 'UC':
    case 'UBP':
    case 'PFC':
    case 'SHS':
    case 'RHS':
    case 'CHS':
      return value
    default:
      return null
  }
}

function toDisplayNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value)
}

function formatDesignationDisplay(
  section: RawSection,
  category: SectionCategoryId,
): string {
  const h = section.h_mm
  const b = section.b_mm
  const d = section.d_mm
  const t = section.t_mm ?? section.t
  const mass = section.massPerM_kg

  switch (category) {
    case 'UB':
    case 'UC':
      return section.designation
    case 'PFC': {
      if (h != null && b != null && mass != null) {
        return `PFC ${toDisplayNumber(h)} x ${toDisplayNumber(b)} x ${toDisplayNumber(mass)}`
      }
      return section.designation
    }
    case 'RHS': {
      if (h != null && b != null && t != null) {
        return `RHS ${toDisplayNumber(h)} x ${toDisplayNumber(b)} x ${toDisplayNumber(t)}`
      }
      return section.designation
    }
    case 'SHS': {
      if (h != null && t != null) {
        return `SHS ${toDisplayNumber(h)} x ${toDisplayNumber(h)} x ${toDisplayNumber(t)}`
      }
      return section.designation
    }
    case 'CHS': {
      if (d != null && t != null) {
        return `CHS ${toDisplayNumber(d)} x ${toDisplayNumber(t)}`
      }
      return section.designation
    }
    default:
      return section.designation
  }
}

function computeProjectedWidths(section: RawSection): ProjectedWidths {
  if (section.projectedMajor_m != null || section.projectedMinor_m != null) {
    return {
      major: section.projectedMajor_m ?? 0,
      minor: section.projectedMinor_m ?? 0,
    }
  }

  switch (section.category) {
    case 'UB':
    case 'UC':
    case 'UBP':
    case 'PFC': {
      const h = section.h ?? toMeters(section.h_mm)
      const b = section.b ?? toMeters(section.b_mm)
      return { major: h, minor: b }
    }
    case 'RHS':
    case 'SHS': {
      const h = section.h ?? toMeters(section.h_mm)
      const b = section.b ?? toMeters(section.b_mm)
      const major = Math.max(h, b)
      const minor = Math.min(h, b)
      return { major, minor }
    }
    case 'CHS': {
      const dFromMm = section.d_mm != null ? section.d_mm / 1000 : undefined
      const hFromMm = section.h_mm != null ? section.h_mm / 1000 : undefined
      const d = section.d ?? dFromMm ?? section.h ?? hFromMm ?? 0
      return { major: d, minor: d }
    }
    default:
      return { major: 0, minor: 0 }
  }
}

export const STEEL_SECTIONS: SteelSection[] = RAW_SECTIONS.reduce<SteelSection[]>(
  (acc, section, index) => {
    const normalizedSection = normalizeSection(section, index)
    const category = toSectionCategoryId(normalizedSection.category)
    if (!category) {
      return acc
    }

    acc.push({
      ...normalizedSection,
      category,
      designationDisplay: formatDesignationDisplay(normalizedSection, category),
      projectedWidths: computeProjectedWidths(normalizedSection),
    })
    return acc
  },
  [],
)

