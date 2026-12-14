# v5 cable sweep

Wires 9 and 11 modelled as BASIC nonlinear cables (`PERFORM CABLE ANALYSIS BASIC`) with
a range of preload. `TENSION` is a preload used to set the unstressed length, not the
final tension; the final tension under self weight is in the table (as-installed state).
Each case folder holds the `.std`, the `.ANL` and the extracted/hand-check JSON.

| Case | Input | W9 T @SW (kN) | W11 T @SW (kN) | W9 slack (ULS) | W11 slack (ULS) | Max tube util | Governing | W9 util | W11 util | Errors/Warn |
|---|---|---|---|---|---|---|---|---|---|---|
| v4 reference | tension-only truss, no preload | 0.115 | 0.051 | 4/4 | 0/4 | 0.24 | m5 ULS9 | 0.0 | 0.1 | 0/0 |
| T00-exact-fit | LENGTH = chord (zero preload) | 0.071 | 0.004 | 4/4 | 1/4 | 0.054 | m5 ULS14 | 0.0 | 0.048 | 4/354 |
| T01-0.05kN | TENSION 0.05 kN | 0.072 | 0.004 | 4/4 | 1/4 | 0.054 | m5 ULS14 | 0.0 | 0.048 | 3/332 |
| T02-0.10kN | TENSION 0.10 kN | 0.072 | 0.004 | 4/4 | 1/4 | 0.054 | m5 ULS14 | 0.0 | 0.048 | 3/331 |
| T03-0.25kN | TENSION 0.25 kN | 0.073 | 0.005 | 4/4 | 1/4 | 0.054 | m5 ULS8 | 0.0 | 0.057 | 3/333 |
| T04-0.50kN | TENSION 0.50 kN | 0.074 | 0.006 | 4/4 | 1/4 | 0.183 | m5 ULS8 | 0.0 | 0.102 | 4/434 |
| T05-1.00kN | TENSION 1.00 kN | 0.076 | 0.009 | 4/4 | 1/4 | 0.183 | m5 ULS8 | 0.0 | 0.102 | 4/433 |
| T06-2.00kN | TENSION 2.00 kN | 0.088 | 0.018 | 4/4 | 1/4 | 0.183 | m5 ULS8 | 0.0 | 0.102 | 3/329 |

Wire strength used for wire utilisation is ASSUMED (fu = 500 N/mm2, gamma_M = 1.5).
A wire is counted as slack when its tension is below 0.01 kN.

## Layout
```
v5-cable-sweep/
  README.md, summary.csv, summary.json
  <case>/Drop Tube Cantilever v5-<case>.std, .ANL, forces.json, results.json
```
