# Project Name
Wind Member Load Calculator for Structural Engineering

## Purpose
A lightweight engineering web app that calculates simplified wind line loads on structural steel members using:

q = 0.5 ρ V² Cq  
w = q (kN/m²) × projected width  
Optional factored load wEd  

The tool integrates structured Blue Book section data to automatically determine projected widths and section properties for different steel families.

The objective is fast, transparent, engineering-grade preliminary wind load estimation — not black-box structural analysis.

## Target User
- Practicing civil/structural engineers performing preliminary design checks
- Engineers needing fast wind load sanity checks before detailed analysis
- Engineering students learning wind loading mechanics
- Internal engineering teams needing consistent simplified load calculations

## Tech Stack
- Frontend: TypeScript + modern SPA framework (React/Vite assumed)
- Backend: None (client-side computation only)
- Database: Static JSON files generated from Blue Book HTML
- Hosting: Static hosting (Vercel / Netlify / GitHub Pages compatible)

## Core Features (MVP)
- [x] Wind pressure calculation using q = 0.5ρV²Cq
- [x] Line load conversion using projected width
- [x] Optional factored load wEd
- [x] Section category + section selection
- [x] Orientation-based projected width selection (major / minor / custom)
- [x] Results panel with units
- [x] UB Blue Book JSON pipeline with flattened schema
- [ ] Full section family coverage (UC, UBP, PFC, Angles, Tees, CHS/SHS/RHS/EHS)
- [ ] Robust section data registry (all categories unified in sections.ts)
- [ ] SECTION_DATA.md documentation for schema + regeneration workflow

## Non-Goals
- Full structural analysis or code-compliant wind design
- Frame/global stability analysis
- Member capacity checks (buckling, bending, shear, etc.)
- Load combinations beyond simple optional factoring
- Cloud database or user account system
- Editable Blue Book data in-app

This tool is for rapid engineering estimation — not final design certification.

## Architecture Decisions
- All Blue Book data stored in flattened JSON format (DB-friendly, no nesting).
- One JSON file per section family under src/data/.
- Generic HTML table parser (scripts/parse-bluebook-table.mjs).
- Family-specific extractor scripts (e.g., extract-ub-from-html.mjs).
- All extractors run from project root to avoid path errors.
- Projected widths precomputed where possible (projectedMajor_m / projectedMinor_m).
- UI supports override width input for non-standard orientation.
- No backend — deterministic client-side calculation.
- Explicit unit naming in property keys (h_mm, Ix_cm4, etc.).
- Windows-compatible CLI commands (cmd / PowerShell safe, no policy changes required).

## Future Enhancements

### Engineering Capability Expansion
- Member self-weight inclusion
- Automatic wind pressure lookup from basic wind speed maps
- Eurocode / MS EN wind loading integration
- Slenderness + buckling quick checks
- Bending capacity comparison (Welx / Wplx integration)
- Serviceability deflection quick check (L/xxx)

### Section Intelligence
- Full Blue Book coverage for all steel families
- Section search/filter by mass, depth, Ix, etc.
- Auto-suggest optimal sections based on target load
- Section comparison mode

### Productivity Features
- Save/load calculation states
- Export PDF calculation sheet
- Generate calculation summary text block for reports
- Unit system toggle (SI / metric variants)

### Data & Infrastructure
- Automated Blue Book scraper update workflow
- Versioned section datasets
- Migration path to API-driven backend if scaling beyond static app
- Optional future database support (SQLite/Postgres)

### Long-Term Direction
Transform from “calculator” to lightweight structural pre-design engine:
- Parametric member modelling
- Multi-load envelope
- Integration with frame analysis tools
- Internal firm tool standardisation
