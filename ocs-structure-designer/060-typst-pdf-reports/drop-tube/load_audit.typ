// Load audit: Drop Tube Cantilever v4 against BS EN 50119:2009 and the previous cantilever report.
// Build: typst compile --root ../.. load_audit.typ ../../090-runs/drop-tube/load_audit.pdf   (screenshots come from outputs.py snapshots)

#set page(paper: "a4", margin: (x: 18mm, y: 18mm), numbering: "1 / 1")
#set text(font: "Arial", size: 9.5pt)
#set par(justify: false, leading: 0.6em)
#set heading(numbering: "1.")
#show heading.where(level: 1): set text(size: 14pt)
#show heading.where(level: 1): it => block(above: 1.4em, below: 0.8em)[#it]

#let blue = rgb("#1f6fb5")
#let red = rgb("#c0392b")
#let amber = rgb("#d68910")
#let green = rgb("#1e8449")
#let grey = rgb("#eef0f2")
#let snap(n) = "/090-runs/drop-tube/snapshots/" + n + ".png"

#let chip(label, col) = box(fill: col, inset: (x: 5pt, y: 2pt), radius: 3pt, text(fill: white, weight: "bold", size: 8pt, label))
#let ok = chip("OK", green)
#let gap = chip("GAP", red)
#let chk = chip("CHECK", amber)

// ---------------------------------------------------------------- title
#align(left)[
  #text(size: 20pt, weight: "bold")[Load audit: Drop Tube Cantilever v4] \
  #text(size: 10pt, fill: luma(90))[
    KVDT2 / KTMB OCS. Model: `Drop Tube Cantilever v4.std`. Checked against BS EN 50119:2009 cl. 6.1 to 6.3
    and the previous engineer's cantilever calculation report (sections 3.0 to 5.0).
  ]
]
#v(4pt)

#block(fill: grey, inset: 10pt, radius: 4pt, width: 100%)[
  *Bottom line.* The model has 6 primary load cases and 9 combinations. They cover self weight, a radial load,
  wind in one sign in each of two directions, and a man-weight load. Against EN 50119 and the previous report,
  these are *missing or doubtful*:
  #v(2pt)
  + No vertical catenary / contact-wire / dropper weight at nodes 5 and 12.
  + Wind only acts in one sign for each direction (EN asks for the most unfavourable direction).
  + No accidental case (release of a conductor force) and no minimum-temperature case.
  + The wind pressure has no gust factor, and the design-wind case still uses the *old* tube and wire diameters.
  + The two wind directions and the construction load are never combined, and the construction case has no reduced wind.
]

// ---------------------------------------------------------------- 1. what exists
= What exists in the model

#figure(
  image(snap("01_model_isometric"), width: 78%),
  caption: [Model as analysed. Mast SHS 150x6.3 (members 1 to 3, node 4 fixed at the top), aluminium 55x6 tubes,
  and two 6 mm wires (9 and 11, "Cir 0.24" = diameter in inches).],
)

== Primary load cases

#let lc-cell(n, title, img, body) = block(breakable: false, width: 100%)[
  #grid(columns: (46%, 1fr), gutter: 8pt,
    image(snap(img), width: 100%),
    [
      #text(weight: "bold", size: 10.5pt)[L#n  #title] \
      #body
    ],
  )
]

#lc-cell(1, "Dead load (DL)", "10_loads_LC01_iso")[
  Self weight, `SELFWEIGHT Y -1`. Applies to every member of the model (STAAD draws no arrows for it). No other permanent load is defined.
]
#v(4pt)
#lc-cell(2, "Radial load (RL, 15 deg)", "10_loads_LC02_iso")[
  Joint loads *FX = 0.92 kN* at node 5 (catenary support) and node 12 (contact-wire support).
  Same value at both nodes. No source for 0.92 kN or the 15 degrees was found in the documents.
]
#v(4pt)
#lc-cell(3, "Wind across track (WL)", "10_loads_LC03_iso")[
  Mast members 1 to 3: uniform `GX 0.087` kN/m. Joint loads `FX` 0.0978 kN (node 5) and 0.1146 kN (node 12).
  *No wind on the tubes or wires.* Single sign (+X).
]
#v(4pt)
#lc-cell(4, "Wind along track (WL)", "10_loads_LC04_iso")[
  Tubes 4 to 12: `GZ -0.0287` kN/m. Mast: `GZ -0.087` kN/m. *No conductor wind loads at nodes 5 and 12.*
  Single sign (out of the page, -Z).
]
#v(4pt)
#lc-cell(5, "Construction (C)", "10_loads_LC05_iso")[
  Joint load *FY = -0.56 kN* at node 5 (about one man). EN 50119 cl. 6.2.8 recommends at least 1.0 kN horizontal
  or 2.0 kN vertical unless working practice excludes it.
]
#v(4pt)
#lc-cell(6, "Design wind pressure (DWP)", "10_loads_LC06_iso")[
  Across-track pressure on every member: mast `GX 0.0621`, tubes `GX 0.0315`, wires `GX 0.0176` kN/m.
  Uses 0.414 kN/m#super[2] (26 m/s, no gust factor) times the *old* diameters (see section 4).
]

== Combinations

Combinations are `REPEAT LOAD` cases because the tension-only wires make the analysis nonlinear. A dot is a factor.

#let comb(n, title, f1, f2, f3, f4, f5, f6, use) = (str(n), title, f1, f2, f3, f4, f5, f6, use)
#let dot(v) = if v == none { [] } else { text(weight: "bold", fill: blue)[#v] }
#let rows = (
  comb(7, "1.3SW + 1.3RL + 1.5C", 1.3, 1.3, none, none, 1.5, none, "ULS"),
  comb(8, "1.3SW + 1.3RL + 1.3WL across", 1.3, 1.3, 1.3, none, none, none, "ULS"),
  comb(9, "1.3SW + 1.3RL + 1.3WL along", 1.3, 1.3, none, 1.3, none, none, "ULS"),
  comb(14, "1.3SW + 1.3RL + 1.3DWP", 1.3, 1.3, none, none, none, 1.3, "ULS"),
  comb(10, "1.0SW", 1.0, none, none, none, none, none, "SLS"),
  comb(11, "1.0SW + 1.0RL", 1.0, 1.0, none, none, none, none, "SLS"),
  comb(12, "1.0SW + 1.0RL + 1.0WL across", 1.0, 1.0, 1.0, none, none, none, "SLS"),
  comb(13, "1.0SW + 1.0RL + 1.0WL along", 1.0, 1.0, none, 1.0, none, none, "SLS"),
  comb(15, "1.0SW + 1.0RL + 1.0DWP", 1.0, 1.0, none, none, none, 1.0, "SLS"),
)
#table(
  columns: (auto, 1fr, 1.2cm, 1.2cm, 1.2cm, 1.2cm, 1.2cm, 1.2cm, 1.3cm),
  align: (center, left, center, center, center, center, center, center, center),
  fill: (x, y) => if y == 0 { rgb("#d6e4f0") } else if calc.rem(y, 2) == 0 { grey } else { white },
  stroke: 0.4pt + luma(180),
  table.header([*LC*], [*Title*], [*L1 DL*], [*L2 RL*], [*L3 WL x*], [*L4 WL z*], [*L5 C*], [*L6 DWP*], [*Use*]),
  ..rows.map(r => (r.at(0), r.at(1), dot(r.at(2)), dot(r.at(3)), dot(r.at(4)), dot(r.at(5)), dot(r.at(6)), dot(r.at(7)), r.at(8))).flatten(),
)
#v(3pt)
Never combined: L3 with L4 (both wind directions), and L5 with any wind case.

// ---------------------------------------------------------------- 2. what's missing
= What is missing

== EN 50119 load cases for a rigid cantilever (cl. 6.3.2.1)

#table(
  columns: (2.6cm, 1fr, 1fr, 1.7cm),
  align: (left, left, left, center),
  fill: (x, y) => if y == 0 { rgb("#d6e4f0") } else { white },
  stroke: 0.4pt + luma(180),
  table.header([*EN 50119 case*], [*What the standard asks for*], [*In the v4 model*], [*Status*]),
  [Permanent (6.2.2)], [Self weight of supports, fittings and conductors; tension of auto-tensioned wires.],
    [L1 self weight of the structure only. No conductor weights at nodes 5 and 12.], [#gap],
  [A: minimum temperature (6.3.1.2)], [Permanent loads plus conductor tension at minimum and design temperature.],
    [Nothing. The 0.92 kN radial load has no stated temperature basis.], [#gap],
  [B: maximum wind (6.3.1.3)], [Permanent loads, conductor tension increased by wind, wind on each element, *most unfavourable direction*.],
    [L3 and L4 exist but in one sign only, and L3 omits tubes/wires, L4 omits conductors.], [#gap],
  [C: ice (6.3.1.4)], [Only where the purchaser specification requires it.], [None.], [#ok],
  [D: wind + ice (6.3.1.5)], ["If necessary".], [None.], [#ok],
  [E: construction (6.3.1.6)], [Permanent + construction/maintenance load (6.2.8) *with reduced wind*.],
    [L5 = 0.56 kN, no reduced wind. Factor 1.5 with 1.3 on permanent is correct (Table 15).], [#chk],
  [F: accidental (6.3.1.7)], [Permanent + unintentional release of one or more conductor forces. Required for rigid cantilevers.],
    [Nothing.], [#gap],
)

#pagebreak()
== Picture: what is applied and what is not

#let S = 2.55   // cm per metre
#let OX = 1.2   // origin x, cm
#let OY = 0.7   // origin y (bottom), cm
#let H = 9.9    // frame height, cm
#let nodes = (
  "1": (0.0, 0.0), "2": (0.0, 2.67), "3": (0.0, 0.6), "4": (0.0, 3.55), "5": (3.0, 2.67),
  "8": (0.5, 2.67), "9": (0.412, 0.884), "10": (1.37, 1.53), "11": (4.5, 1.53), "12": (3.0, 1.03),
)
#let members = (("1","3"), ("3","2"), ("2","4"), ("2","8"), ("3","9"), ("8","5"), ("9","10"), ("10","11"), ("5","11"), ("11","12"), ("10","12"), ("10","5"))
#let px(n) = OX + nodes.at(n).at(0) * S
#let py(n) = H - (OY + nodes.at(n).at(1) * S)

#let arrow(x1, y1, x2, y2, col, dashed: false, w: 1.4pt) = {
  let a = calc.atan2(x2 - x1, y2 - y1)
  let L = 0.28
  let hx(d) = x2 - L * calc.cos(a + d)
  let hy(d) = y2 - L * calc.sin(a + d)
  place(top + left, line(start: (x1 * 1cm, y1 * 1cm), end: (x2 * 1cm, y2 * 1cm),
    stroke: (paint: col, thickness: w, dash: if dashed { "dashed" } else { "solid" })))
  place(top + left, polygon(fill: col, stroke: none,
    (x2 * 1cm, y2 * 1cm), (hx(0.45rad) * 1cm, hy(0.45rad) * 1cm), (hx(-0.45rad) * 1cm, hy(-0.45rad) * 1cm)))
}
#let tag(x, y, body, col) = place(top + left, dx: x * 1cm, dy: y * 1cm, text(size: 7.5pt, fill: col, weight: "bold", body))
#let frame(content) = box(width: 100%, height: H * 1cm, stroke: 0.5pt + luma(190), inset: 0pt, {
  for m in members {
    place(top + left, line(start: (px(m.at(0)) * 1cm, py(m.at(0)) * 1cm), end: (px(m.at(1)) * 1cm, py(m.at(1)) * 1cm),
      stroke: (paint: luma(120), thickness: if m.at(0) in ("5", "10", "11") and m.at(1) in ("11", "12") and (m.at(0), m.at(1)) in (("5","11"), ("10","12")) { 0.7pt } else { 2.4pt })))
  }
  for n in nodes.keys() {
    place(top + left, dx: px(n) * 1cm - 2pt, dy: py(n) * 1cm - 2pt, circle(radius: 2pt, fill: black))
    place(top + left, dx: px(n) * 1cm + 4pt, dy: py(n) * 1cm + 2pt, text(size: 7pt, fill: luma(90), n))
  }
  content
})

#grid(columns: (1fr,), gutter: 8pt,
  [
    #text(weight: "bold", fill: blue)[Applied now] \
    #frame({
      // L2 radial and L3 conductor wind (+X) at nodes 5 and 12
      for n in ("5", "12") { arrow(px(n), py(n), px(n) + 1.2, py(n), blue) }
      tag(px("5") + 0.1, py("5") - 0.55, [L2 0.92 kN (+L3 0.10 kN)], blue)
      tag(px("12") + 0.1, py("12") - 0.55, [L2 0.92 kN (+L3 0.11 kN)], blue)
      // L5 construction
      arrow(px("5") - 0.7, py("5") - 0.2, px("5") - 0.7, py("5") + 0.9, blue)
      tag(px("5") - 1.6, py("5") + 1.0, [L5 0.56 kN], blue)
      // L1 self weight
      arrow(px("8") + 1.2, py("8") + 0.1, px("8") + 1.2, py("8") + 1.0, blue)
      tag(px("8") + 1.3, py("8") + 0.8, [L1 self weight], blue)
      // mast wind (+X) hatching
      for k in range(0, 7) { arrow(OX - 0.9, H - OY - 0.3 - k * 0.38 * S, OX - 0.25, H - OY - 0.3 - k * 0.38 * S, blue, w: 0.9pt) }
      tag(0.05, 0.1, [L3 mast wind 0.087 kN/m (+X)], blue)
      // out-of-plane symbol for L4 / L6
      tag(px("11") - 1.3, py("11") - 0.8, [L4 / L6 act out of plane], rgb("#6c3483"))
    })
  ],
  [
    #text(weight: "bold", fill: red)[Not applied (to find or confirm)] \
    #frame({
      // vertical conductor weight
      for n in ("5", "12") { arrow(px(n) + 0.6, py(n) - 0.1, px(n) + 0.6, py(n) + 1.0, red, dashed: true) }
      tag(px("5") - 0.4, py("5") - 0.55, [Conductor weight (catenary, contact wire, droppers)], red)
      tag(px("12") + 0.7, py("12") + 0.8, [Conductor weight], red)
      // reversed wind / radial
      for n in ("5", "12") { arrow(px(n), py(n) + 0.35, px(n) - 1.2, py(n) + 0.35, red, dashed: true) }
      tag(px("12") - 2.4, py("12") + 0.55, [Reversed radial / wind (-X)], red)
      // reversed mast wind
      for k in range(0, 7) { arrow(OX - 0.25, H - OY - 0.3 - k * 0.38 * S, OX - 0.9, H - OY - 0.3 - k * 0.38 * S, red, dashed: true, w: 0.9pt) }
      // accidental release
      arrow(px("11") + 0.15, py("11") - 0.2, px("11") - 0.9, py("11") - 0.2, amber, dashed: true)
      tag(px("11") - 3.0, py("11") - 0.7, [F: release of a conductor force], amber)
      // construction 2 kN
      arrow(px("5") - 0.7, py("5") - 0.2, px("5") - 0.7, py("5") + 1.5, amber, dashed: true)
      tag(px("5") - 3.0, py("5") + 1.7, [E: 1 to 2 kN + reduced wind], amber)
      tag(3.4, 0.3, [A: minimum temperature (no case at all)], red)
    })
  ],
)
#text(size: 8pt, fill: luma(90))[Schematic, not to scale; node numbers as in the model. Dashed arrows are not in v4.
Load directions in the model: +X across track, Y up, Z along track (out of the page).]

// ---------------------------------------------------------------- 3. wind
= Wind pressure: what v4 uses against EN 50119

EN 50119 eq. 6: q = 1/2 Gq Gt rho V#super[2], with Gq = 2.05 (lines about 10 m high), Gt = 1.0, rho = 1.225 kg/m#super[3].
At V = 26 m/s: q = 0.849 kN/m#super[2] with the gust factor, 0.414 kN/m#super[2] without it.
The pressure behind v4 load case 6 is 0.414 kN/m#super[2] = 1/2 x 1.225 x 26#super[2], *so no gust factor is included*.

#let bar-row(label, v4, en, en_ng, note) = (
  label,
  [#v4],
  [#en],
  [#en_ng],
  note,
)
#table(
  columns: (3.4cm, 2.2cm, 3.2cm, 3.2cm, 1fr),
  align: (left, center, center, center, left),
  fill: (x, y) => if y == 0 { rgb("#d6e4f0") } else { white },
  stroke: 0.4pt + luma(180),
  table.header([*Element*], [*v4 (kN/m)*], [*EN 50119, with Gq (kN/m)*], [*EN 50119, no Gq (kN/m)*], [*What the v4 number really is*]),
  ..bar-row([Mast SHS 150, C#sub[str] 1.4], [0.087 (L3, L4) \ 0.0621 (L6)], [0.178], [0.087],
    [0.414 x 1.4 x 0.150 for L3 / L4 (no gust). L6 uses C = 1.0.]),
  ..bar-row([Tube 55 mm, C#sub[str] 0.7], [0.0315 (L6) \ 0.0287 (L4)], [0.033], [0.016],
    [0.414 x 0.0761: the *old 76.1 mm CHS* diameter.]),
  ..bar-row([Wire 6 mm, G#sub[c] 0.75, C#sub[c] 1.0], [0.0176 (L6)], [0.0038], [0.0019],
    [0.414 x 0.0424: the *old 42.4 mm CHS* diameter.]),
)
#v(3pt)
#text(size: 8pt, fill: luma(90))[The diameter match is inferred from the numbers: the original `.std` with its comments was not in the folder.
The basis of 0.0287 kN/m (L4, tubes) was not identified.]

// ---------------------------------------------------------------- 4. findings
= Findings and what to check

#let sev(s) = if s == "High" { chip("HIGH", red) } else if s == "Med" { chip("MED", amber) } else { chip("LOW", green) }
#table(
  columns: (0.7cm, 1fr, 3.6cm, 1.5cm),
  align: (center, left, left, center),
  fill: (x, y) => if y == 0 { rgb("#d6e4f0") } else { white },
  stroke: 0.4pt + luma(180),
  table.header([*\#*], [*Finding*], [*Source*], [*Severity*]),
  [1], [No vertical conductor load (catenary, contact wire, droppers) at nodes 5 and 12. Without it the arm and mast carry less vertical load than in service.],
    [EN 6.2.2; previous report 3.0 b], [#sev("High")],
  [2], [Wind direction is single-sign. Both directions should be run and the worse used.], [EN 6.3.1.3], [#sev("High")],
  [3], [No gust factor Gq = 2.05 in the dynamic pressure. If 26 m/s is a 10-minute mean, all wind is half of EN 50119. Previous report used 35 and 40 m/s.], [EN 6.2.4.2 eq. 6; previous report 3.0], [#sev("High")],
  [4], [No accidental case (release of a conductor force) for a rigid cantilever.], [EN 6.3.1.7, 6.3.2.1], [#sev("High")],
  [5], [Design-wind case L6 uses the old 76.1 mm and 42.4 mm diameters on the tubes and wires.], [EN 6.2.4.3, 6.2.4.7], [#sev("Med")],
  [6], [L3 (across) has no wind on tubes and wires. L4 (along) has no conductor wind. The two are never combined.], [EN 6.2.4.5], [#sev("Med")],
  [7], [No minimum-temperature case A. The 0.92 kN radial load needs a temperature and span basis.], [EN 6.3.1.2, 6.2.7], [#sev("Med")],
  [8], [Construction load 0.56 kN against EN's recommended 1.0 kN (horizontal) or 2.0 kN (vertical), and no reduced wind in the combination.], [EN 6.2.8, 6.3.1.6], [#sev("Med")],
  [9], [Partial factors match EN 50119 Table 15: 1.3 on permanent and wind, 1.5 on construction load combined with 1.3 on permanent. An accidental case would use 1.0 throughout.], [EN 6.3.3, Table 15], [#ok],
  [10], [The L/100 deflection limit is a rule of thumb from the previous report ("taken from other railways organizations"). EN 50119 cl. 6.4.5 gives no number and defers to the purchaser specification. Member 8 (42x4) exceeds it: 37.2 mm against 31.3 mm.], [EN 6.4.5; previous report 5.1], [#sev("Med")],
)

== Questions only you can answer
+ Is 26 m/s a gust-inclusive design value from the KTMB specification, or a 10-minute mean?
+ Where does the 0.92 kN radial load come from (track radius, stagger, span, mid-point anchor)?
+ What vertical load should the catenary and contact wire put on nodes 5 and 12?
+ Does KTMB require ice, reduced-wind construction, or accidental cases, and which construction load applies?

// ---------------------------------------------------------------- 5. reactions
= Resulting support reactions (node 4, unfactored)

Format of the MAX. LOADS table. Static is case 11. Wind is the increment over static. Total is the sum of absolute values.
Report axes assumed: x across track (STAAD X), y along track (STAAD Z), z vertical (STAAD Y).

#table(
  columns: (2cm, 1fr, 1fr, 1fr, 1fr, 1.5cm),
  align: (left, center, center, center, center, left),
  fill: (x, y) => if y == 0 { rgb("#d6e4f0") } else { white },
  stroke: 0.4pt + luma(180),
  table.header([], [*STATIC*], [*WIND ACROSS*], [*WIND ALONG*], [*TOTAL*], []),
  [Fx], [−1.840], [−0.521], [0], [2.361], [kN],
  [Fy], [0], [0], [+0.738], [0.738], [kN],
  [Fz], [+1.263], [0], [0], [1.263], [kN],
  [Mx], [0], [0], [−1.299], [1.299], [kNm],
  [My], [−2.488], [−0.923], [0], [3.411], [kNm],
  [Mz], [0], [0], [−1.030], [1.030], [kNm],
)
These values change when the items above are fixed, in particular items 1 to 3.
