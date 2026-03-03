import ubSections from './ub.json'
import rhsSections from './rhs.json'

export type SectionCategoryId =
  | 'UB'
  | 'UC'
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
  category: SectionCategoryId
  h?: number
  b?: number
  d?: number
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
  projectedWidths: ProjectedWidths
}

export const SECTION_CATEGORIES: SectionCategory[] = [
  { id: 'UB', label: 'Universal Beams (UB)' },
  { id: 'UC', label: 'Universal Columns (UC)' },
  { id: 'PFC', label: 'Parallel Flange Channels (PFC)' },
  { id: 'SHS', label: 'Square Hollow Sections (SHS)' },
  { id: 'RHS', label: 'Rectangular Hollow Sections (RHS)' },
  { id: 'CHS', label: 'Circular Hollow Sections (CHS)' },
]

const RAW_SECTIONS: RawSection[] = [...ubSections, ...rhsSections]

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
    case 'PFC': {
      const h = section.h ?? 0
      const b = section.b ?? 0
      return { major: h, minor: b }
    }
    case 'RHS':
    case 'SHS': {
      const h = section.h ?? 0
      const b = section.b ?? 0
      const major = Math.max(h, b)
      const minor = Math.min(h, b)
      return { major, minor }
    }
    case 'CHS': {
      const d = section.d ?? section.h ?? 0
      return { major: d, minor: d }
    }
    default:
      return { major: 0, minor: 0 }
  }
}

export const STEEL_SECTIONS: SteelSection[] = RAW_SECTIONS.map((section) => ({
  ...section,
  projectedWidths: computeProjectedWidths(section),
}))

