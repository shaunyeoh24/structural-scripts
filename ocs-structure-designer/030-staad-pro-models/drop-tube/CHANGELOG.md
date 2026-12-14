# Drop Tube Cantilever: model versions

| Version | Change |
|---|---|
| v4 | Design basis. Wires 9 and 11 are tension-only rods. Combinations use REPEAT LOAD. |
| v5 | Nonlinear cable sweep. Diverged, not used (see `050-experiments/`). |
| v6 | Members 8 and 10 changed to 42x4 aluminium. |
| v7 | User-provided table (PIP55X6, PIP42X4) for section names. Combinations switched to LOAD COMB. |
| v8 | 6 mm wire added to the user table (PIPWIRE6MMTENSIONONLYROD). Results identical to v7. |

LOAD COMB gives higher utilisation than REPEAT LOAD (member 8: 0.581 vs 0.502). Wire 9 carries about 0.08 kN under LOAD COMB where REPEAT LOAD has it slack. v2, v3 and the original .ANL are in `archive/`.
