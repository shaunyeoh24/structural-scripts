import { readFileSync } from 'node:fs'
import path from 'node:path'
import * as cheerio from 'cheerio'

// Used to represent a value that should be parsed as a number from a table cell.
// If parsing fails, the value will be null.
type ParsedNumeric = number | null

// Basic interface describing a section row parsed from the HTML table.
export interface SectionBase {
  id: string
  designation: string
  category: string
  [key: string]: string | number | null
}

// Input required for building the 'designation' and id for a section.
export interface DesignationBuildInput {
  sizeText: string
  thicknessText: string
  rawText: string
  currentSizePrefix: string
}

// Shape of designation info returned by buildDesignation.
export type DesignationInfo = {
  id: string
  designation: string
} & Record<string, string | number | null>

// Describes a mapping from a column index to a key, and optionally a transform for the value.
export type ColumnMapping =
  | string
  | {
      key: string
      transform?: (value: ParsedNumeric) => string | number | null
    }

// Mapping of column indexes to their parsing keys or transforms.
export type ColumnMap = Record<number, ColumnMapping>

// Options required for parsing a Blue Book HTML table.
export interface ParseOptions<TSection extends SectionBase> {
  htmlPath: string // Path to input HTML file
  category: TSection['category'] // The section type/category
  buildDesignation: (input: DesignationBuildInput) => DesignationInfo | null // Builds ids/info for each section
  columnMap: ColumnMap // Maps table columns to object keys
  postProcess?: (section: TSection) => void // Optional callback to further mutate the section after parsing
  expectedHeaderTokensByIndex?: Record<number, string> | Record<string, string> // For header validation
}

// Utility: Parses a numeric string (with possible spaces/commas) to a number, or returns null if invalid.
function toNumber(text: string): ParsedNumeric {
  const cleaned = text.replace(/\s+/g, '').replace(/,/g, '')
  if (!cleaned) return null
  const value = Number(cleaned)
  return Number.isNaN(value) ? null : value
}

// Utility: Standardizes the appearance of header text for comparison/mapping.
function normalizeHeaderText(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/\u00a0/g, ' ')
    .trim()
    .toLowerCase()
}

// Main parsing function. Loads HTML table, validates headers, and builds an array of section objects.
export function parseBlueBookTable<TSection extends SectionBase>({
  htmlPath,
  category,
  buildDesignation,
  columnMap,
  postProcess,
  expectedHeaderTokensByIndex,
}: ParseOptions<TSection>): TSection[] {
  // Load HTML from disk and parse with Cheerio
  const absoluteHtmlPath = path.resolve(htmlPath)
  const html = readFileSync(absoluteHtmlPath, 'utf8')
  const $ = cheerio.load(html)

  // Extract header row, normalize header tokens for future validation/mapping
  const headerRow = $('#secpropsdimsprops .sticky-tbody table thead tr').last()
  const headerTokens = headerRow
    .find('th')
    .map((_, th) => normalizeHeaderText($(th).text()))
    .get()

  // Optionally check that headers match expectations (for data integrity)
  if (expectedHeaderTokensByIndex) {
    Object.entries(expectedHeaderTokensByIndex).forEach(([idxText, expected]) => {
      const idx = Number(idxText)
      const actual = headerTokens[idx] ?? ''
      const expectedNormalized = normalizeHeaderText(expected)
      if (!actual.includes(expectedNormalized)) {
        throw new Error(
          `Header mismatch at column ${idx} for ${category}. Expected token "${expected}" but saw "${actual}".`,
        )
      }
    })
  }

  // Find all table body rows in the HTML table
  const rows = $('#secpropsdimsprops .sticky-tbody table tbody tr')

  // Begin collecting all parsed sections
  const sections: TSection[] = []

  // Used to preserve the last known "prefix" in multi-row designation fields
  let currentSizePrefix = ''

  // Iterate through each table row to build section objects
  rows.each((_, row) => {
    const $row = $(row)

    // Find the table header cell that designates the section type
    const th = $row.find('th.sectionDesignation')
    if (!th.length) return // Ignore rows without a section designation

    // Extract fields from the 'th' for designation info
    const sizeDiv = th.find('.anglePaddingSize')
    const thicknessDiv = th.find('.anglePaddingThickness')
    const sizeTextRaw = sizeDiv.text().replace(/\s+/g, ' ').trim()
    const thicknessTextRaw = thicknessDiv.text().replace(/\s+/g, ' ').trim()
    const rawThText = th.text().replace(/\s+/g, ' ').trim()

    // If a new size prefix is encountered (not just a nbsp), update it
    if (sizeTextRaw && sizeTextRaw !== '&nbsp;') {
      currentSizePrefix = sizeTextRaw
    }

    // Use buildDesignation callback to generate id/designation (+ extra fields)
    const designationInfo = buildDesignation({
      sizeText: sizeTextRaw,
      thicknessText: thicknessTextRaw,
      rawText: rawThText,
      currentSizePrefix,
    })

    // If row cannot be identified with an id/designation, skip it
    if (!designationInfo) return

    // Separate out id/designation from any extra fields returned from buildDesignation
    const { id, designation, ...designationFields } = designationInfo
    // Find table data cells (with actual numeric/string data)
    const tds = $row.find('td')
    if (!tds.length) return

    // Start building the object for this section
    const section = {
      id,
      designation,
      category,
      ...designationFields,
    } as TSection

    // Iterate through each data cell ('td'), mapping to correct property and applying any transforms
    tds.each((idx, td) => {
      const mapping = columnMap[idx]
      if (!mapping) return

      // Get raw string from cell, convert to number if relevant
      const rawCellText = $(td).text()
      const numericValue = toNumber(rawCellText)

      // Determine the target property key and optional transform function
      const key = typeof mapping === 'string' ? mapping : mapping.key
      const transform =
        typeof mapping === 'string' || !mapping.transform
          ? null
          : mapping.transform

      // Set the parsed value (with transform if provided) on the section object
      const value = transform ? transform(numericValue) : numericValue
      ;(section as Record<string, string | number | null>)[key] = value
    })

    // Optionally allow a callback to mutate or correct the section afterwards
    if (postProcess) {
      postProcess(section)
    }

    // Save this section to the output array
    sections.push(section)
  })

  // Return the full array of parsed section objects
  return sections
}
