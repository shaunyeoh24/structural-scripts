# Line definition prototypes

Five scratch prototypes for defining a **Route > Line > Support** model and stepping the radial-force check (i-1, i, i+1) along it.
Each is the radial-force playground plus a new collapsible **Line definition** panel above the input window and a **Line map** card (plan / 3D) on top of the main column.

| File | Definition style | Navigation |
|---|---|---|
| `proto-1-table.html` | Spreadsheet table of supports (typed chainage or span, padlock chooses which drives) | click a row, arrows |
| `proto-2-filmstrip.html` | Scrolling strip of support cards, `+` inserts between | click a card, arrows |
| `proto-3-ruler.html` | Chainage ruler: drag ticks, spans coloured by curvature | drag the i-1..i+1 lens |
| `proto-4-stepper.html` | Edit only the trio i-1, i, i+1 and the two spans | big step buttons, jump dropdown |
| `proto-5-paste.html` | Paste / type the line as text (Excel-friendly) | caret row, arrows |

Shared: `src/core.js` (model, chainage rules, geometry, feeds the playground's `S`), `src/shell.js` (panel, map, arrow-key navigation), `src/base.css`.
Rebuild after editing `src/` or the playground: `python build.py` (output files are generated, standalone, open in a browser).

Model notes
- A mast has one chainage (typed, or from the previous mast + span) and can serve several lines; R, b, T_S, side are per line.
- R is the radius of the span *after* the mast, + turns left looking up-chainage, blank = straight. Each span is drawn as a circular arc.
- The sample data is loosely traced from the Klang layout plan (K 33.789 to K 34.329); curves and stagger are illustrative, not as-built.
- Edits made in the playground's own input window are what-if only; they are overwritten when the focus moves.


## v0.3 (`../radial-force/radial-force-toy-v0.3.html`)

Built by `build.py` from `src/v3-*.js` + `v3.css` (the v0.2 files are untouched).

- **Convention A**: every side is left / right *facing increasing chainage* (mast side, stagger side, curve direction); magnitudes are positive. See `../radial-force/stagger-sign-convention.pdf`.
- **Source of truth per line**: arc span `l` (chainage difference unless typed) and versine `h` + curve direction. Radius is derived: exact (`h = R(1 - cos(l/2R))`) for geometry and the closure check, shortcut `l^2/8h` for the force.
- **Force**: Kiessling shortcut (arc as span). The exact sine form is `LD.force(line, i, true)`, shown in the F cell tooltip; reference implementation in `../radial-force/radial_exact.py`.
- **Panel**: Filmstrip / Ruler toggle (`#film`, `#ruler` in the URL pick the start view). **Spreadsheet** page behind the navbar with full name, symbol and unit in every header, derived R and F_Ri per line, and a closure error for shared masts.
- **Sample data**: the Down Main is the practice sheet of the stagger note (masts M1-M8, so F_R2..F_R7 = -48.5, +535.4, -228.7, -226.9, +35.2, -553.2 N at H = 10 kN); the Up Main is invented.
