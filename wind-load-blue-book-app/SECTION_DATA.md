# Blue Book Section Data Pipeline

This document describes the structure and regeneration workflow for Blue Book section data used in the wind load calculator.

## Schema Principles

### Flattened JSON Structure
All section data uses a **flat, database-friendly schema** with no nested objects. Properties are named with explicit units (e.g., `h_mm`, `Ix_cm4`, `projectedMajor_m`) to avoid ambiguity.

### Required Fields
Every section record contains:
- `id`: Unique identifier (e.g., `UB_1016x305x584`)
- `designation`: Human-readable name (e.g., `1016 x 305 x 584 UB`)
- `category`: Section family (e.g., `UB`, `RHS`, `CHS`)

### Projected Widths
Pre-computed projected widths are included for wind calculations:
- `projectedMajor_m`: Major projected width in meters (largest face dimension)
- `projectedMinor_m`: Minor projected width in meters (smallest face dimension)

### Source Metadata
Hot/Cold variants include a `source` field:
- `source: "HOT"` or `source: "COLD"`

## File Organization

### Naming Convention
- Single-source files: `{category}.json` (e.g., `ub.json`, `uc.json`, `pfc.json`)
- Hot/Cold variants: `{category}-{source}.json` (e.g., `chs-hot.json`, `rhs-cold.json`)

### Available Files

#### Universal Sections
- `ub.json` - Universal Beams (UB)
- `uc.json` - Universal Columns (UC)
- `ubp.json` - Universal Bearing Piles (UBP)

#### Channels
- `pfc.json` - Parallel Flange Channels (PFC)

#### Hollow Sections - Hot Formed
- `chs-hot.json` - Circular Hollow Sections (CHS)
- `rhs-hot.json` - Rectangular Hollow Sections (RHS)
- `ehs-hot.json` - Elliptical Hollow Sections (EHS)

#### Hollow Sections - Cold Formed
- `chs-cold.json` - Circular Hollow Sections (CHS)
- `rhs-cold.json` - Rectangular Hollow Sections (RHS)
- `shs-cold.json` - Square Hollow Sections (SHS)

## Regeneration Workflow

### Prerequisites
- Node.js installed
- Blue Book HTML files in `data-source/` directory
- Run from project root: `cd wind-load-blue-book-app`

### Windows Commands (cmd/PowerShell)

```cmd
REM Universal sections
tsx scripts\extract-ub-from-html.ts
tsx scripts\extract-uc-from-html.ts
tsx scripts\extract-ubp-from-html.ts

REM Channels
tsx scripts\extract-pfc-from-html.ts

REM Hot hollow sections
tsx scripts\extract-chs-hot-from-html.ts
tsx scripts\extract-rhs-hot-from-html.ts
tsx scripts\extract-ehs-hot-from-html.ts

REM Cold hollow sections
tsx scripts\extract-chs-cold-from-html.ts
tsx scripts\extract-rhs-cold-from-html.ts
tsx scripts\extract-shs-cold-from-html.ts
```

### Important Notes
- **Always run from project root** to avoid `ENOENT` path errors
- **No cross-source deduplication**: Hot and Cold variants remain separate files even if they contain sections with identical nominal sizes
- Output files are written to `src/data/` directory
- Legacy `rhs.json` has been retired in favor of source-separated files

## Data Source
All section data extracted from [Steel for Life Blue Book](https://www.steelforlifebluebook.co.uk/) HTML tables.

## Future Expansion
This source-separated approach allows for:
- Additional manufacturing variants (e.g., special grades, coatings)
- Multiple Blue Book editions
- Custom section data from other sources
- Section property comparisons between Hot/Cold variants