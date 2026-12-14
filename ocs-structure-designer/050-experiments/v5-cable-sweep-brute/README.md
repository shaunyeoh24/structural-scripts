# v5 cable sweep

Wires 9 and 11 modelled as BASIC nonlinear cables (`PERFORM CABLE ANALYSIS BASIC`) with
a range of preload. `TENSION` is a preload used to set the unstressed length, not the
final tension; the final tension under self weight is in the table (as-installed state).
Each case folder holds the `.std`, the `.ANL` and the extracted/hand-check JSON.

| Case | Input | W9 T @SW (kN) | W11 T @SW (kN) | W9 slack (ULS) | W11 slack (ULS) | Max tube util | Governing | W9 util | W11 util | Errors/Warn |
|---|---|---|---|---|---|---|---|---|---|---|
| v4 reference | tension-only truss, no preload | 0.115 | 0.051 | 4/4 | 0/4 | 0.24 | m5 ULS9 | 0.0 | 0.1 | 0/0 |
| T01-0.05kN | TENSION 0.05 kN | 0.063 | 0.004 | 4/4 | 1/4 | 0.051 | m5 ULS14 | 0.0 | 0.045 | 4/1836 |

Wire strength used for wire utilisation is ASSUMED (fu = 500 N/mm2, gamma_M = 1.5).
A wire is counted as slack when its tension is below 0.01 kN.

## Layout
```
v5-cable-sweep/
  README.md, summary.csv, summary.json
  <case>/Drop Tube Cantilever v5-<case>.std, .ANL, forces.json, results.json
```
