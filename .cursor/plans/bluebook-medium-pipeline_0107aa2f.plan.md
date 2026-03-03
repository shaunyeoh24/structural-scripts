---
name: bluebook-medium-pipeline
overview: Implement medium-batch Blue Book extractors and data outputs while keeping hot/cold section families in separate JSON files for future source-specific expansion.
todos:
  - id: normalize-uc-extractor
    content: Normalize UC extractor style and conventions to match UB extractor.
    status: pending
  - id: add-non-split-extractors
    content: Add extractors and outputs for UBP, PFC, and hot EHS.
    status: pending
  - id: add-source-separated-hollow-extractors
    content: Add separate extractors for hot/cold CHS and RHS, and cold SHS, with separate JSON outputs.
    status: pending
  - id: regenerate-source-separated-jsons
    content: Generate and verify all target source-separated JSON files under src/data.
    status: pending
  - id: document-section-data-source-separation
    content: Document schema, source-separated outputs, and Windows-safe regeneration commands in SECTION_DATA.md.
    status: pending
isProject: false
---

# Implement Medium Batch Blue Book Pipeline (Source-Separated)

## Scope

Deliver extraction + JSON generation + documentation for:

- UC, UBP, PFC
- CHS, SHS, RHS, EHS

Preserve **separate source outputs** where source pages differ (e.g., Hot vs Cold), and do not merge/dedupe across sources in this pass.

## Key Decision (Updated)

- Keep hot and cold hollow section datasets as distinct JSONs to preserve expandability and allow differing properties for same nominal size.
- Replace previous merge strategy with source-specific outputs and stable naming.

## Files/Patterns To Reuse

- Generic parser: [c:/Users/ptnasal/OneDrive/02 SOFTWARE, EXCEL, CODING, SCRIPTING PROJECTS/Office Scripts/structural-scripts/wind-load-blue-book-app/scripts/parse-bluebook-table.mjs](c:/Users/ptnasal/OneDrive/02 SOFTWARE, EXCEL, CODING, SCRIPTING PROJECTS/Office Scripts/structural-scripts/wind-load-blue-book-app/scripts/parse-bluebook-table.mjs)
- Existing extractor conventions:
  - [c:/Users/ptnasal/OneDrive/02 SOFTWARE, EXCEL, CODING, SCRIPTING PROJECTS/Office Scripts/structural-scripts/wind-load-blue-book-app/scripts/extract-ub-from-html.mjs](c:/Users/ptnasal/OneDrive/02 SOFTWARE, EXCEL, CODING, SCRIPTING PROJECTS/Office Scripts/structural-scripts/wind-load-blue-book-app/scripts/extract-ub-from-html.mjs)
  - [c:/Users/ptnasal/OneDrive/02 SOFTWARE, EXCEL, CODING, SCRIPTING PROJECTS/Office Scripts/structural-scripts/wind-load-blue-book-app/scripts/extract-uc-from-html.mjs](c:/Users/ptnasal/OneDrive/02 SOFTWARE, EXCEL, CODING, SCRIPTING PROJECTS/Office Scripts/structural-scripts/wind-load-blue-book-app/scripts/extract-uc-from-html.mjs)

## Implementation Steps

1. Normalize extractor conventions

- Align UC extractor formatting and behavior with UB extractor style.
- Keep flattened keys with explicit unit suffixes.
- Keep root-relative input/output paths.

1. Add non-split family extractors

- Add:
  - `extract-ubp-from-html.mjs`
  - `extract-pfc-from-html.mjs`
  - `extract-hot-ehs-from-html.mjs`
- Generate:
  - `src/data/ubp.json`
  - `src/data/pfc.json`
  - `src/data/hot-ehs.json`

1. Add source-separated hollow family extractors

- CHS:
  - `extract-hot-chs-from-html.mjs` -> `src/data/hot-chs.json`
  - `extract-cold-chs-from-html.mjs` -> `src/data/cold-chs.json`
- SHS:
  - `extract-cold-shs-from-html.mjs` -> `src/data/cold-shs.json`
- RHS:
  - `extract-hot-rhs-from-html.mjs` -> `src/data/hot-rhs.json`
  - `extract-cold-rhs-from-html.mjs` -> `src/data/cold-rhs.json`

1. ID strategy for source-separated datasets

- Use stable IDs per extractor as `<family>_<designationCore>`.
- Keep `category` by family (`CHS`, `SHS`, `RHS`, etc.) and preserve source distinction via filename (and optional `source` field if needed in a later pass).
- Do not dedupe between hot/cold files.

1. Regenerate data outputs

- Regenerate/update all target JSONs listed above.
- Replace legacy minimal `src/data/rhs.json` with split source files (`hot-rhs.json`, `cold-rhs.json`) in this data-pipeline pass.

1. Add concise documentation

- Create [c:/Users/ptnasal/OneDrive/02 SOFTWARE, EXCEL, CODING, SCRIPTING PROJECTS/Office Scripts/structural-scripts/wind-load-blue-book-app/SECTION_DATA.md](c:/Users/ptnasal/OneDrive/02 SOFTWARE, EXCEL, CODING, SCRIPTING PROJECTS/Office Scripts/structural-scripts/wind-load-blue-book-app/SECTION_DATA.md)
- Include:
  - Flattened schema rules
  - Source-separated file list and rationale
  - Windows-safe regeneration commands run from project root
  - ENOENT avoidance note

## Validation Checklist

- All generated JSONs are non-empty and flat (no nested objects).
- Each record has `id`, `designation`, and `category`.
- Projected widths populated where derivable.
- Same nominal size may validly exist in both hot and cold files without overwrite.

## Out of Scope (next pass)

- App integration updates in `src/data/sections.ts`.
- Unified registry logic deciding whether to expose hot/cold as separate selectable categories or merged UI views.

