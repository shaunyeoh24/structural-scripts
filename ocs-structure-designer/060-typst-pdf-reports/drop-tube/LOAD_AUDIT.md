# Load-case audit: Drop Tube Cantilever v4

Sources: BS EN 50119:2009 cl. 6.1-6.3 (read pp. 33-47), "Cantilever calculation report_updated.pdf"
(pp. 1-22: sections 3.0, 4.0, 5.0 and attachment layout), `Drop Tube Cantilever v4.std` lines 122-222.

Status key: OK = consistent, CHECK = cannot confirm from the documents, GAP = missing or inconsistent.

## 1. Load cases vs EN 50119 clause 6.3

EN 50119 cl. 6.3.2.1: a **rigid** cantilever uses cases A, B, C, (D if necessary), E and F; a hinged one uses A, B, C, (D).

| EN 50119 case | Content | Previous report | v4 model | Status |
|---|---|---|---|---|
| Permanent loads (6.2.2) | self weight of cantilever, fittings, conductor weights | LC1 self weight "whole structure incl. wire, clamps"; LC2 vertical load of catenary and contact wire | L1 = STAAD self weight only. **No vertical catenary / contact wire / dropper load** at nodes 5 and 12 | GAP (confirm) |
| A: minimum temperature | permanent + conductor tension at min./design temperature (6.3.1.2) | not stated | none | GAP / CHECK (radial load 0.92 kN has no temperature basis stated) |
| B: maximum wind | permanent + conductor tension increased by wind + wind on each element, **most unfavourable direction** (6.3.1.3) | LC3/LC4 wind both directions across/along | L3 across and L4 along are single-sign (+X, -Z) | GAP (no reversed wind) |
| C: ice | only if purchaser specifies | not applicable | none | OK for Malaysia, confirm spec |
| D: wind + ice | only if necessary | not applicable | none | OK |
| E: construction and maintenance | permanent + construction load (6.2.8) **with reduced wind** | LCB adds LC5 (man weight) | L5 = 0.56 kN down at node 5, combination 7 = 1.3SW+1.3RL+1.5C, **no reduced wind** | CHECK (see 2) |
| F: accidental | permanent + unintentional release of a conductor force (6.3.1.7, 6.2.9) | not considered | none | GAP for a rigid cantilever |

## 2. Specific values

* **Construction load (6.2.8):** EN recommends at least 1.0 kN horizontal or 2.0 kN vertical for other structure types,
  at the most unfavourable node. v4 uses 0.56 kN (man weight). The clause allows omission "where appropriate working
  practices are adopted", so the purchaser specification (KTMB) should state which applies.
* **Partial factors (EN 50119 cl. 6.3.3, Table 15):** 1.3 on permanent actions and wind, 1.5 on construction load
  combined with 1.3 on permanent, 1.0 throughout for accidental cases. The model's factors match (1.3 and 1.5 on case 5).
  Correction: an earlier version of this audit said EN 50119 gave no factors; Table 15 was missed.
* **Deflection limit:** L/100 is a rule of thumb from the previous report (5.1, "taken from other railways
  organizations"). EN 50119 cl. 6.4.5 gives no number and defers to the purchaser specification.
* **Wind speed / dynamic pressure (6.2.4.2, eq. 6):** q = 1/2 Gq Gt rho V^2, with **Gq = 2.05** for lines about 10 m high,
  Gt = 1.0, rho = 1.225 kg/m3.
  The pressure behind v4 load case 6 is 0.414 kN/m2, which is exactly 1/2 x 1.225 x 26^2 (no gust factor).
  With Gq = 2.05 the same 26 m/s gives **0.849 kN/m2 (2.05x higher)**. The previous report analysed 35 m/s (serviceability)
  and 40 m/s (resistance); 26 m/s is lower than both. Confirm 26 m/s is a gust-inclusive value from the purchaser spec.
* **Wind on members (6.2.4.5 / 6.2.4.7 / 6.2.4.3):** wind on cantilevers is summed element by element.

  | Element | EN 50119 formula | v4 value | What v4 value corresponds to |
  |---|---|---|---|
  | Mast SHS 150 (C_str 1.4, G_str 1.0) | q x 1.4 x 0.150 | L3/L4 0.087 kN/m; L6 0.0621 kN/m | 0.414 x 1.4 x 0.150 = 0.087 (C 1.4, no gust); 0.0621 = 0.414 x 0.150 (C 1.0) |
  | Tubes 55 mm (C_str 0.7) | q x 0.7 x 0.055 | L6 0.0315 kN/m | 0.414 x 0.0761 = **0.0315: the old 76.1 mm CHS diameter** |
  | Wires 6 mm (G_c 0.75, C_c 1.0) | q x 0.75 x 0.006 | L6 0.0176 kN/m | 0.414 x 0.0424 = **0.0176: the old 42.4 mm CHS diameter** |
  | Tubes, L4 | - | 0.0287 kN/m | basis not identified |

  So load case 6 on members 4-12 still uses the diameters of the sections that were replaced (inferred from the numbers; the
  original file with its comments was not available to confirm). This overstates tube and wire wind by about 38% and 4.6x
  respectively, while the mast and all members are understated by the missing gust factor.

## 3. Items needing a source before the table can be trusted

1. Origin of the radial load 0.92 kN at nodes 5 and 12 (same value at both): previous report LC3 includes mid-point anchor.
2. Conductor wind forces 0.0978 / 0.1146 kN at nodes 5 / 12 in L3 (EN eq. 8 needs span lengths and conductor diameters).
3. Missing vertical conductor loads at nodes 5 and 12.
4. Wind speed 26 m/s: gust-inclusive or 10-min mean?

## 4. Reactions in the MAX. LOADS format

Produced by `outputs.py reactions` (see `work/reactions_table.txt`). Definitions:

* STATIC = reaction at the drop-tube node 4 in unfactored case 11 (1.0 SW + 1.0 RL).
* WIND ACROSS = reaction(case 12) - reaction(case 11).  WIND ALONG = reaction(case 13) - reaction(case 11).
* TOTAL = |static| + |across| + |along| (this reproduces the sums in the reference table, e.g. 7.07 + 6.73 + 7.07 = 20.87).
* Axes: report x = across track = STAAD X, report y = along track = STAAD Z, report z = vertical = STAAD Y (assumed;
  the reference figure does not state it).
* Only one wind direction was analysed, so "+/-" in the reference table cannot yet be filled honestly (see B above).
