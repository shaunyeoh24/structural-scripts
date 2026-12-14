# ocs-structure-designer

| Folder | Holds |
|---|---|
| `010-engineering-references/` | BS EN 50119, Kiessling, the earlier cantilever report |
| `020-excel-design-repository/` | Excel input workbooks (Static Station canopy) |
| `030-staad-pro-models/` | `.std` models, with a CHANGELOG per model |
| `040-code-helpers/` | `staad_runner` (analyse, extract, hand-check), `static_station` (workbook audit), `typst/lib.typ` |
| `060-typst-pdf-reports/` | Typst sources and the finished PDFs |
| `050-experiments/` | Exploratory work: v5 cable sweep (abandoned), radial-force notes and playground |
| `070-submission/` | Files that go to the colleague |
| `090-runs/` | Generated output, git-ignored |

Build the Drop Tube report: `040-code-helpers/staad_runner/build_report.sh "<path to .std>"` (needs STAAD.Pro open).
Static Station review: run `040-code-helpers/static_station/static-station-calc.py`, then `typst compile --root . 060-typst-pdf-reports/static-station/static-station-review.typ <out.pdf>` from this folder.
