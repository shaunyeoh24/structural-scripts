# Cross-section drawing (CSD) input parameters

Reference for the geometric values a designer prescribes on one OCS cross-section drawing (CSD) at a support:
what each is called on the KTMB drawings, what Kiessling and EN 50119 call it, and the name we use in the input form.

Sources: KTMB CSDs (K 34.266 UL, K 30.820 U and the older ABB/BHP drawings), Kiessling et al. *Contact Lines for
Electrical Railways* 3rd ed., BS EN 50119:2009.
Items marked (?) are inferred from the drawings and not confirmed.

## Conventions we use

- Look along **increasing chainage** (the KTMB drawing notes say the view is based on increasing chainage).
  The span between supports i and i+1 is in the direction of increasing chainage.
- **Left / right** of the track are taken in that direction.
- Lateral values are **positive towards the support**. Stagger `b` is therefore positive **away from** the support
  (Kiessling Fig. 4.3), and the track curvature is positive when the support is on the inside of the curve.
- Enter values in **mm as drawn** (type 350, not 0.35). The calculation converts to m.
- Heights are measured from **top of rail (ToR)**.

## Terminology: track axis to support face

| Where | Term |
|---|---|
| KTMB drawings | an unlabelled dimension (2990, 3043, 2770, 2457) from the track axis to the track-side face of the mast |
| Kiessling | "distance between track axis and front face of pole". Symbol `PA` (Ch. 15) and `T_PA`, "distance between track-side face of pole A and the track centre line" (Ch. 12). The design-data tables also list a "standard spacing" and a "minimum distance" for it. |
| EN 50119 | no term |
| Older spreadsheet | "mast offset" (the spreadsheet's own name) |
| **Used here** | **Track-to-support-face distance, `T_S,i` (mm)**, from Kiessling's `T_PA` with "pole" replaced by "support" |

Kiessling's "Pole setting" (15.3) is about installing poles and is not this dimension.

## Field list

| Value | On KTMB drawings | Kiessling / EN 50119 | Used in the form (name, symbol, unit) |
|---|---|---|---|
| Location | LOCATION K 30.820 U | – | Chainage, km (3 d.p.), plus line (U/D/UL) |
| Support type | "101" (?) (the allocation table lists "9/001/101 Cantilever mast") | "pole type" | Support type / code |
| Rake | RAKE: R6, L15 | "pole inclination", mm/m on Kiessling's data sheet (tolerance ±0.3°). EN 50119: "inclination of poles". | Support inclination (rake), with an L/R toggle. mm/m (?) |
| Track to support face | unlabelled dimension | `T_PA` / `PA`, see above | **`T_S,i`**, mm |
| Track spacing | 4570 | not checked | Track spacing, mm |
| Track name | UP LOOP, SIDING 1, TRACK: UP | – | Track name |
| Cant | CANT: 0, 90, 37 mm | "cant", mm | Cant, mm, with a direction toggle |
| Track radius | not on the drawing | `R` | Radius `R_k`, m, from the alignment |
| Contact wire height | CW HEIGHT 4600 | `h_CW` "contact wire height above top of rail". EN 50119 3.4.3: to the lower face, perpendicular to the track. `H_CWnom` (3.4.6) is the nominal value at a support. | **`h_CW`**, mm |
| System height | SYS HEIGHT 1200 | `h_SH` | **`h_SH`**, mm |
| Messenger wire height | MW HEIGHT 5800 | Kiessling says "catenary wire" | Derived: `h_CW + h_SH` (4600 + 1200 = 5800). Checked against the drawing value. |
| Stagger | 350 or 230 with an arrow | "contact wire stagger", `b` | **`b`**, mm, with an arrow (←/→) toggle. Stored with the + = away from the support sign. |
| Earth wire height | EW HEIGHT 6290 | EN 50119: "earth wires" | EW height, mm |
| Return conductor height | RC HEIGHT 5940 | EN 50119: "return conductors" | RC height, mm |
| Support levels | triangles: 6427, 5753, 4433 | – | Support top level and cantilever fixing levels, mm |
| Datum | ToR, H.R.L., R.L. | "ToR" | Top of rail |
| Wire number | WIRE NUMBER 460 | – | Wire reference (optional) |
| Foundation, guy anchor, bending moments | −895, −1005, ANC FND / GND / LOC, OFFSET, BM | – | Separate optional group, not needed for the geometry |

Kiessling's list of the support data needed to dimension a cantilever matches this table: contact wire height,
contact wire and catenary wire stagger, the distance between the track-side face of the pole and the track centre
line, pole inclination, track radius and line gradient.

## Entry flow

Do not ask the designer to type signs. The drawings use plain numbers and arrows, so the form does the same.

1. Look along increasing chainage.
2. Give the **side of the track the support is on** (left or right), and the **track-to-support-face distance `T_S,i`**.
3. For each track: the distance from its neighbour or from the support face, cant, `h_CW`, `h_SH`, and the stagger
   with a ←/→ toggle.
4. The form derives the signed offset and the signed `b` (+ away from the support), then computes the radial
   force `F_R` and reports the support type (push-off or pull-off) as an output.

## Push-off and pull-off (Kiessling's definition)

The support type is defined by the direction of the contact wire's lateral force on the support, which is the radial
force `F_R`:

- Ch. 3 (stitch wires, near Fig. 3.29): "At pull-off supports, the lateral force exerted by the contact wire is
  directed away from the pole. At push-off supports it is directed towards the pole."
- §4.1 (pp. 188–189, after Eq. 4.7, and again with Eqs. 4.10–4.12): the radial force is positive towards the pole
  at push-off supports and negative away from the pole at pull-off supports.
- Ch. 11 (cantilevers, Fig. 11.4), the same thing seen from the steady arm: at a pull-off support the wire is pulled
  towards the pole (steady arm in tension); at a push-off support it is pushed away from the pole (compression).

So push-off / pull-off is the **sign of `F_R`**, and `F_R` = stagger term + curvature term. It is an output, not an
input:

- On tangent track the curvature term is zero, so the stagger zig-zag alone decides it.
- On a curve the curvature term usually dominates: supports on the inside of the curve tend to be push-off and
  supports on the outside pull-off, more or less whatever the stagger. In the five-case table of the radial-force
  notes, a support inside the curve with stagger towards it is still push-off (+645 N), and one outside the curve
  with stagger away from it is still pull-off (−645 N).

The designer's inputs are the stagger side (arrow towards or away from the support) and size. Correction: an
earlier version of this note said the type is the same bit as the stagger side; that only holds on tangent track.

## Open points

- The unit of RAKE. mm/m is the guess from Kiessling's data sheet.
- Whether the track-to-support-face distance is measured horizontally at rail level or in the canted track plane.
- What H.R.L. stands for.
- What each foundation level on the drawings refers to.
- Whether "101" is the mast type code.

## Status in the radial-force toy

Implemented so far (`050-experiments/radial-force/radial-force-toy.html`):

- Track and wire inputs use fixed left/right signs, looking along increasing chainage: track curvature + = curves to
  the left, stagger + = right of the track axis. The track and the wire therefore stay put whatever the supports do.
- Each support has its own side (left or right) and its own `T_S`. A button beside each `T_S` row shows the support
  type that follows from `F_R` (push-off or pull-off). Clicking it moves that support to the other side of the
  track, which reverses `F_R` and swaps the type. The inspector's Push-off / Pull-off toggle does the same.
- `F_R` is computed exactly at support i. At i−1 and i+1 it is estimated by assuming the span beyond repeats (same
  length and curvature, stagger returning to `b_i`).
- Clicking a support (plan or 3D) opens the inspector: `T_S`, the stagger relative to that support (away / towards)
  and |b|, the type, and `F_R`. Esc or a click on empty space deselects.
- The other fields above (cant, heights, rake, track spacing and so on) are not implemented yet.

Design decision (toy): support inputs never change the track geometry or the wire position. This is why the track
and stagger signs are global rather than relative to the support. The formula itself (Kiessling Eq. 4.12) stays
support-relative; the toy converts by the support's side (a support on the right sees −1 × the force a support on
the left would see).
