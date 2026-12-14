#!/usr/bin/env bash
# One-shot pipeline: analyse a .std in the running STAAD.Pro, hand-check, build the PDF.
# Usage: ./build_report.sh "../../030-staad-pro-models/drop-tube/Drop Tube Cantilever v8.std"
cd "$(dirname "$0")"
STD="${1:?usage: build_report.sh path/to/model.std}"
PY=".venv/Scripts/python.exe"
ROOT="../.."
"$PY" extract_forces.py "$STD"            # -> 090-runs/drop-tube/forces.json
"$PY" handcheck.py                        # forces.json -> results.json
typst compile --root "$ROOT" "$ROOT/060-typst-pdf-reports/drop-tube/report.typ" "$ROOT/090-runs/drop-tube/utilisation.pdf"
echo "PDF: $(cd "$ROOT" && pwd)/090-runs/drop-tube/utilisation.pdf"
