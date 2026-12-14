#import "/040-code-helpers/typst/lib.typ": *
#import "@preview/cetz:0.4.2": canvas, draw
#import "/090-runs/static-station/static-station-data.typ": sheets, dt, broken

#show: setup.with(
  title: "Static_Station canopy.xlsx",
  subtitle: "What the sheet does, and how it compares with EN 50119 and Kiessling",
  source: "Static_Station canopy.xlsx (16 sheets), Cantilever calculation report_updated.pdf",
  codes: "BS EN 50119:2009, Kiessling et al. Contact Lines for Electrical Railways, 3rd ed.",
)

#let f3(x) = str(calc.round(x, digits: 3))
#let f2(x) = str(calc.round(x, digits: 2))
#let f1(x) = str(calc.round(x, digits: 1))
#let f4(x) = str(calc.round(x, digits: 4))

= Overview

The workbook is a *load generator* for OCS cantilevers and masts. For each combination of wind speed (30, 35, 40 m/s)
and track radius (tangent, R1200, R900, R600) one sheet takes the wire and mast data, works out the loads that go
on the support, and lists them in a block called "APPLIED LOAD IN STAAD". The loads are then typed into a STAAD model.
The sheet "R600(W30) Droptube" is the one behind the Drop Tube Cantilever STAAD models (v4 to v8): every load number
in that model can be traced to a cell in it (Section 11).

#callout(kind: "ok", title: "The arithmetic is sound")[
  Every number I recomputed from the sheet's own inputs (conductor weight, radial force, wind on wires, masts and tubes)
  reproduces the sheet to the printed precision. The sheet's *method* is where the questions are, not its arithmetic.
]

#callout(kind: "warn", title: "What to know before carrying on (details in Sections 4 to 10)")[
  + *No gust factor.* The wind pressure is ½ #sym.rho $V^2$. EN 50119 eq. (6) multiplies by $G_q G_t$ = 2.05 for
    contact lines about 10 m high. If 30/35/40 m/s are 10-minute mean speeds, every wind load is 2.05 times too low.
    If they are already gust speeds, the sheet is right. The workbook does not say which.
  + *The Drop Tube sheet uses 26 m/s*, although its own header says 30 m/s. Every other sheet uses the speed in its name.
  + *The radial force follows Kiessling Eqs. 4.4 to 4.12 correctly*, but only when the stagger alternates in sign. The Drop Tube
    sheet (stagger 0.30 / 0.35 / 0.35 m) and Tan(W35) (0.23 / 0.23 / 0.35 m) do not alternate, so their stagger part is almost zero.
    Tan(W35) gives 0.038 kN where a zig-zag stagger gives 0.289 kN.
  + *The tube wind load uses insulator factors.* The cantilever tube row multiplies by 1.05 #sym.times 1.2, which are the
    insulator values of eq. (9). Table 13 gives $C_"str"$ = 0.7 for a circular tube.
  + *The conductor weight (0.478 kN) is calculated but is not in the STAAD model.*
  + *The roll-up sheet "Overall Cases" is broken for the Drop Tube column*: four #raw("#REF!") cells and two cells that
    point at the wrong rows. Its bending-moment and displacement results are typed numbers, not links.
  + Not present anywhere: reversed wind direction, minimum-temperature and accidental cases, wind-induced tension change.
]

== Check map

#let node(x, y, w, h, txt, col: c-blue) = {
  import draw: *
  rect((x, y), (x + w, y + h), fill: col.lighten(85%), stroke: 0.7pt + col, radius: 0.1)
  content((x + w / 2, y + h / 2), box(width: (w - 0.2) * 1cm, align(center, text(size: 7.5pt, txt))))
}
#fig(
  canvas(length: 1cm, {
    import draw: *
    node(0, 1.3, 3.0, 3.6, [*Inputs*\ span, versine, stagger, tension, wire diameters, wind speed, mast data])
    node(3.7, 4.0, 4.3, 0.9, [*A* (Sec. 4)\ conductor weight])
    node(3.7, 2.8, 4.3, 0.9, [*B* (Sec. 5)\ radial force, Kiessling])
    node(3.7, 1.6, 4.3, 0.9, [*C* (Sec. 6)\ wind pressure $q$, EN eq. (6)])
    node(8.7, 3.4, 4.0, 0.9, [*D* (Sec. 7)\ wind on wires, eq. (8)])
    node(8.7, 2.2, 4.0, 0.9, [*E* (Sec. 8)\ wind on mast and tubes, eq. (11)])
    node(8.7, 0.9, 4.0, 0.9, [*F* (Sec. 9)\ construction, missing cases], col: c-amber)
    node(13.4, 2.7, 3.5, 1.5, [*APPLIED LOAD IN STAAD*\ (per case sheet)], col: c-green)
    node(13.4, 0.9, 3.5, 1.3, [*G* (Sec. 10)\ "Overall Cases" roll-up], col: c-red)
    line((3.0, 3.1), (3.7, 3.1), mark: (end: ">"))
    line((8.0, 2.05), (8.7, 2.05), mark: (end: ">"))
    line((8.0, 3.25), (8.7, 3.85), mark: (end: ">"))
    line((12.7, 3.2), (13.4, 3.2), mark: (end: ">"))
    line((15.15, 2.7), (15.15, 2.2), mark: (end: ">"))
  }),
  [Where each check sits in the sheet's calculation chain. A, B, D and E produce the loads that appear in the applied-load block.],
)

= Workbook anatomy

#table(
  columns: (auto, auto, 1fr),
  fill: (_, r) => if r == 0 { c-blue } else if calc.odd(r) { c-grey } else { white },
  table.header(text(fill: white)[*Sheet*], text(fill: white)[*State*], text(fill: white)[*Role*]),
  [Tan(W30), R1200(W30), R900(W30)], [visible], [Case sheets for 30 m/s: tangent, R #sym.gt.eq 1200, 900 #sym.lt.eq R #sym.lt 1200.],
  [R600(W30) Droptube], [visible], [The 30 m/s, R < 600 sheet, rewritten for the UB 457 drop-tube mast. *Source of the STAAD model loads.*],
  [Tan/R1200/R900/R600 (W35)], [visible], [Same four cases at 35 m/s. Tan(W35) has four extra rows (crossbeam).],
  [Tan/R1200/R900/R600 (W40)], [visible], [Same four cases at 40 m/s.],
  [Overall Cases], [visible], [Pulls the "APPLIED LOAD IN STAAD" block of every case sheet into one table, plus typed STAAD results (max bending moment, top displacement).],
  [Load & Mast Type (CM), (SM)], [hidden], [Typed tables (Tables 14 to 19): mast reactions Nz, Mx, Vy, My, Vx, Mz per mast type and radius, for 35, 40 and 50 m/s and for viaduct plinths. No formulas.],
  [Mast Type & Rake], [hidden], [Typed lookup of vertical load, bending moment, mast type and rake against wind speed and radius. Only formula: a text key (CONCAT).],
)

Each case sheet has the same layout:

+ *Self weight data*: kg/m of masts and wires, additional loads (cantilever and clamps 840 N, technician 1000 N, maintenance load 560 N).
+ *Tension in wire* and the *geometry* (span, versine, stagger, mast offset).
+ *Radial load* of each wire: ratio #sym.times tension.
+ *Wind load*: dynamic pressure, then force per metre on masts and wires.
+ *APPLIED LOAD IN STAAD*: the numbers to type into the model.

= Inputs and symbols (sheet "R600(W30) Droptube")

#symbols((
  ($l$, "Span (left = right)", [#dt.span], "m", sheet[B27, D27]),
  ($f$, "Versine of the wire polygon on the curve", [#dt.versine], "m", sheet[B28, D28]),
  ($b_(i-1), b_i, b_(i+1)$, "Stagger at the left, centre and right support", [0.30 / 0.35 / 0.35], "m", sheet[B29:D29]),
  ($H$, "Conductor tension (messenger and contact wire, each)", [#dt.t], "kN", sheet[B22, B23]),
  ($V$, "Wind speed actually used", [#dt.v], "m/s", sheet[B60]),
  ($d_"MW"$, "Messenger wire diameter", [#dt.d_mw], "mm", sheet[B81]),
  ($d_"CW"$, "Contact wire diameter", [#dt.d_cw], "mm", sheet[B82]),
  ($w_"MW"$, "Messenger wire mass", [0.596], "kg/m", sheet[B10]),
  ($w_"CW"$, "Contact wire mass", [0.952], "kg/m", sheet[B11]),
  ($rho$, "Air density", [1.225], [kg/m#super[3]], sheet[C60]),
  ($C_"str"$, "Drag factor of a structure (1.4 for square / H sections)", [1.4], "-", sheet[F65:F68]),
  ($G_c, C_c$, "Conductor response and drag factors", [0.75 and 1.0], "-", sheet[F81]),
), caption: [Symbols and inputs. The messenger (10.5 mm, 0.596 kg/m) matches Kiessling's DIN 48 201 70 mm#super[2] E-Cu row exactly.])

== Where the inputs are measured

#let kc = 0.0608
#let track(x) = -kc * calc.pow(x - 4.8, 2)

#fig(
  canvas(length: 1.45cm, {
    import draw: *
    let ys = 1.09
    let xs = (0, 4.8, 9.6)
    let bs = (0.30, 0.35, 0.35)
    let pts = range(0, 97).map(i => (i * 0.1, track(i * 0.1)))
    line(..pts, stroke: (dash: "dashed", paint: luma(120)))
    line((6.7, -1.15), (7.1, -0.38), stroke: 0.4pt + luma(120))
    content((5.7, -1.3), text(size: 8pt, fill: luma(90))[track centre line (dashed)])
    let wp = xs.zip(bs).map(p => (p.at(0), track(p.at(0)) + p.at(1) * ys))
    line(..wp, stroke: 1.5pt + c-blue)
    // chord for the versine
    line((0, track(0)), (4.8, 0), stroke: (dash: "dotted", paint: luma(150)))
    // versine: from the chord midpoint, perpendicular to the chord, to the track curve
    let cdx = 4.8 - 0
    let cdy = 0 - track(0)
    let cn = calc.sqrt(cdx * cdx + cdy * cdy)
    let nx = -cdy / cn
    let ny = cdx / cn
    let mx = 2.4
    let my = track(0) / 2
    let lo = 0.0
    let hi = 1.5
    for _ in range(40) {
      let t = (lo + hi) / 2
      if my + t * ny - track(mx + t * nx) < 0 { lo = t } else { hi = t }
    }
    line((mx, my), (mx + lo * nx, my + lo * ny), mark: (start: ">", end: ">", scale: 0.5), stroke: 0.9pt)
    line((2.1, -0.95), (2.4, -0.72), stroke: 0.4pt + luma(120))
    content((2.0, -1.15), text(size: 8pt)[$f$ (versine)])
    for (i, x) in xs.enumerate() {
      let y = track(x)
      rect((x - 0.12, y - 0.72), (x + 0.12, y - 0.48), fill: luma(90), stroke: none)
      line((x, y - 0.48), (x, y), stroke: 0.8pt + luma(90))
      circle((x, y), radius: 0.05, fill: luma(120), stroke: none)
      line((x, y), (x, wp.at(i).at(1)), mark: (end: ">", scale: 0.45), stroke: 0.9pt + c-amber)
      circle(wp.at(i), radius: 0.06, fill: c-blue, stroke: none)
    }
    content((0.0, wp.at(0).at(1) + 0.4), text(size: 8pt, fill: c-amber)[$b_(i-1)$])
    content((4.45, wp.at(1).at(1) + 0.25), text(size: 8pt, fill: c-amber)[$b_i$])
    content((9.6, wp.at(2).at(1) + 0.4), text(size: 8pt, fill: c-amber)[$b_(i+1)$])
    content((0, track(0) - 1.0), text(size: 8pt)[support $i-1$])
    content((4.8, -1.0), text(size: 8pt)[support $i$])
    content((9.6, track(9.6) - 1.0), text(size: 8pt)[support $i+1$])
    // spans
    line((0, -3.1), (4.8, -3.1), mark: (start: ">", end: ">", scale: 0.5), stroke: 0.5pt)
    line((4.8, -3.1), (9.6, -3.1), mark: (start: ">", end: ">", scale: 0.5), stroke: 0.5pt)
    content((2.4, -3.35), text(size: 8pt)[$l = 30$ m])
    content((7.2, -3.35), text(size: 8pt)[$l = 30$ m])
    // tension arrows at the two ends of the wire
    let a = wp.at(0)
    let c1 = wp.at(1)
    let dx = c1.at(0) - a.at(0)
    let dy = c1.at(1) - a.at(1)
    let n = calc.sqrt(dx * dx + dy * dy)
    line(a, (a.at(0) - dx / n * 1.0, a.at(1) - dy / n * 1.0), mark: (end: ">"), stroke: 1pt + c-amber)
    content((a.at(0) - 1.0, a.at(1) - 0.15), text(size: 8pt, fill: c-amber)[$H$])
    let e = wp.at(2)
    let e0 = wp.at(1)
    let ex = e.at(0) - e0.at(0)
    let ey = e.at(1) - e0.at(1)
    let en = calc.sqrt(ex * ex + ey * ey)
    line(e, (e.at(0) + ex / en * 1.0, e.at(1) + ey / en * 1.0), mark: (end: ">"), stroke: 1pt + c-amber)
    content((e.at(0) + 1.0, e.at(1) + 0.15), text(size: 8pt, fill: c-amber)[$H$])
    // radial force at support i
    line((4.8, 1.5), (4.8, wp.at(1).at(1) + 0.08), mark: (end: ">"), stroke: 1.4pt + c-red)
    content((5.0, 1.45), text(size: 8pt, fill: c-red)[$F_(R i)$ radial force on support $i$], anchor: "west")
  }),
  [*Plan view* (looking down), not to scale: the lateral distances ($f$, $b$) are drawn about 7 times larger than the
   30 m span. Dotted: the chord between two supports; $f$ is the gap between chord and track curve at mid-span,
   drawn perpendicular to the chord. Because the sideways scale is exaggerated, the slant of this arrow is schematic;
   on the real 30 m span the chord is almost parallel to the track and the versine points across it.
   The wire (blue) sits at the stagger $b$ (orange arrows) from the track centre line at each support; the tension $H$ pulls along
   the wire.],
)

#let s2 = 1.6
#let P(x, y) = (x * s2, y * s2)
#fig(
  canvas(length: 1cm, {
    import draw: *
    // members of the STAAD model (global X horizontal = across track, Y up)
    let nodes = (
      "1": (0, 0), "3": (0, 0.6), "2": (0, 2.67), "4": (0, 3.55), "8": (0.5, 2.67),
      "5": (3.0, 2.67), "9": (0.41154, 0.883963), "10": (1.37, 1.53), "11": (4.5, 1.53), "12": (3.0, 1.03),
    )
    let mast = (("1", "3"), ("3", "2"), ("2", "4"))
    let tubes = (("2", "8"), ("8", "5"), ("3", "9"), ("9", "10"), ("10", "11"), ("11", "12"), ("10", "5"))
    let wires = (("5", "11"), ("10", "12"))
    // track centre line at the sheet's mast offset
    let tx = 0.075 + 4.254  // mast face (half of 150 mm) + sheet's offset; convention assumed, see text
    line(P(tx, -0.3), P(tx, 4.1), stroke: (dash: "dashed", paint: luma(120)))
    content(P(tx, 4.35), text(size: 8pt)[track centre line (assumed)])
    line(P(0.075, -0.55), P(tx, -0.55), mark: (start: ">", end: ">", scale: 0.5), stroke: 0.5pt)
    content(P(2.2, -0.85), text(size: 8pt)[mast face to track centre 4.254 m (sheet B30, "mast offset")])
    for m in mast { line(P(..nodes.at(m.at(0))), P(..nodes.at(m.at(1))), stroke: 3.2pt + c-navy) }
    for m in tubes { line(P(..nodes.at(m.at(0))), P(..nodes.at(m.at(1))), stroke: 1.8pt + c-blue) }
    for m in wires { line(P(..nodes.at(m.at(0))), P(..nodes.at(m.at(1))), stroke: (paint: c-red, thickness: 0.9pt, dash: "dashed")) }
    for (k, v) in nodes { circle(P(..v), radius: 0.05, fill: black, stroke: none) }
    // member labels: number, section, name where the model notes give one
    let lab(a, b, txt, dx: 0, dy: 0, col: c-blue, anc: "center") = {
      let p = nodes.at(a)
      let q = nodes.at(b)
      content(P((p.at(0) + q.at(0)) / 2 + dx, (p.at(1) + q.at(1)) / 2 + dy),
        box(fill: white.transparentize(15%), inset: 1.5pt, text(size: 7pt, fill: col, txt)), anchor: anc)
    }
    lab("2", "4", [*M3* mast SHS 150], dx: 0.25, anc: "west", col: c-navy)
    lab("3", "2", [*M2*], dx: 0.25, anc: "west", col: c-navy)
    lab("1", "3", [*M1*], dx: 0.25, anc: "west", col: c-navy)
    lab("2", "8", [*4*], dy: -0.22)
    lab("8", "5", [*6* 55x6 tube], dy: 0.22)
    lab("3", "9", [*5*], dx: 0.3, dy: -0.05, anc: "west")
    lab("9", "10", [*7* 55x6 tube], dx: 0.2, dy: -0.3, anc: "west")
    lab("10", "5", [*12* 55x6 tube], dx: -0.15, dy: 0.15, anc: "east")
    lab("10", "11", [*8* registration arm, 42x4], dy: 0.22)
    lab("11", "12", [*10* steady arm, 42x4], dx: 0.0, dy: -0.6)
    lab("5", "11", [*9* wire], dx: -0.2, dy: 0.12, col: c-red, anc: "east")
    lab("10", "12", [*11* wire], dy: -0.22, col: c-red)
    content(P(0.75, 3.65), text(size: 7.5pt)[4 (fixed support)])
    content(P(0.3, 2.85), text(size: 7.5pt)[2]); content(P(0.3, 0.45), text(size: 7.5pt)[3]); content(P(0.55, 2.85), text(size: 7.5pt)[8]); content(P(0.4, 1.0), text(size: 7.5pt)[9]); content(P(1.37, 1.7), text(size: 7.5pt)[10])
    content(P(3.15, 2.85), text(size: 7.5pt)[5])
    content(P(3.15, 0.85), text(size: 7.5pt)[12])
    content(P(4.7, 1.53), text(size: 7.5pt)[11])
    content(P(-0.2, 0.0), text(size: 7.5pt)[1])
    // fixed support symbol
    rect(P(-0.2, 3.55), P(0.2, 3.7), fill: luma(200), stroke: 0.6pt)
    // loads at nodes 5 and 12: radial force (X) and wind across (X)
    for n in ("5", "12") {
      let p = nodes.at(n)
      line(P(p.at(0), p.at(1) + 0.08), P(p.at(0) + 1.0, p.at(1) + 0.08), mark: (end: ">"), stroke: 1.3pt + c-red)
      line(P(p.at(0), p.at(1) - 0.08), P(p.at(0) + 0.45, p.at(1) - 0.08), mark: (end: ">"), stroke: 1.3pt + c-green)
    }
    content(P(0.6, 3.95), text(size: 7.5pt)[#text(fill: c-red)[red: radial $F_R$] #h(6pt) #text(fill: c-green)[green: wire wind] #h(6pt) (both +X)], anchor: "west")
    // wind on the mast
    for y in (0.4, 1.2, 2.0, 2.8) {
      line(P(-0.9, y), P(-0.1, y), mark: (end: ">"), stroke: 0.8pt + c-green)
    }
    content(P(-1.25, 1.6), text(size: 7.5pt, fill: c-green)[wind on mast (per metre)], angle: 90deg)
    // wire labels
    
  }),
  [*Elevation of the STAAD model* (looking along the track, X across track, Y up), to scale in metres. Wires (red dashed)
   are the two members modelled as tension-only rods. Labels give the STAAD member number, section and, for members 8 and 10, the names used in this project. The track centre line is placed 4.254 m from the mast face; the sheet does not state the measuring point (see the note below). The sheet's radial force and wire wind load are the horizontal
   point loads at nodes 5 and 12; the mast wind load is per metre of mast. Wind along the track acts into the page.],
)

#fig(
  canvas(length: 1cm, {
    import draw: *
    let u = 0.035 // cm per mm, same scale for every section
    let cx = (0.6, 1.8, 3.6, 5.6, 9.4)
    let base = 0
    // wind arrows
    for y in (-0.2, 0.0, 0.2) { line((-0.9, y), (-0.1, y), mark: (end: ">"), stroke: 0.8pt + c-green) }
    content((-0.5, 0.65), text(size: 8pt, fill: c-green)[wind $q$])
    // MW and CW (solid wires, to scale)
    circle((cx.at(0), 0), radius: 10.5 * u / 2, fill: c-navy.lighten(60%), stroke: 0.6pt)
    circle((cx.at(1), 0), radius: 12.3 * u / 2, fill: c-navy.lighten(60%), stroke: 0.6pt)
    // tubes (55x6 and 42x4)
    circle((cx.at(2), 0), radius: 55 * u / 2, fill: c-blue.lighten(75%), stroke: 0.6pt)
    circle((cx.at(2), 0), radius: 43 * u / 2, fill: white, stroke: 0.6pt)
    circle((cx.at(3), 0), radius: 42 * u / 2, fill: c-blue.lighten(75%), stroke: 0.6pt)
    circle((cx.at(3), 0), radius: 34 * u / 2, fill: white, stroke: 0.6pt)
    // SHS 150
    rect((cx.at(4) - 150 * u / 2, -150 * u / 2), (cx.at(4) + 150 * u / 2, 150 * u / 2), fill: c-navy.lighten(75%), stroke: 0.6pt)
    rect((cx.at(4) - (150 - 12.6) * u / 2, -(150 - 12.6) * u / 2), (cx.at(4) + (150 - 12.6) * u / 2, (150 - 12.6) * u / 2), fill: white, stroke: 0.6pt)
    // projected-width dimension lines below each
    let dim(x, w, txt, yy) = {
      line((x - w * u / 2, yy), (x + w * u / 2, yy), mark: (start: "|", end: "|", scale: 0.5), stroke: 0.5pt)
      content((x, yy - 0.55), text(size: 7.5pt, txt))
    }
    dim(cx.at(0), 10.5, [$d_"MW"$ 10.5], -1.1)
    dim(cx.at(1), 12.3, [$d_"CW"$ 12.3], -1.7)
    dim(cx.at(2), 55, [OD 55\ ID 43], -1.1)
    dim(cx.at(3), 42, [OD 42\ ID 34], -1.1)
    dim(cx.at(4), 150, [SHS 150 (all in mm)], -2.9)
    content((0.2, 1.3), text(size: 7.5pt)[wires: $G_c$ 0.75, $C_c$ 1.0], anchor: "west")
    content((4.6, 1.8), text(size: 7.5pt)[tubes: $C_"str"$ 0.7 (EN)])
    content((cx.at(4), 3.0), text(size: 7.5pt)[mast: $C_"str"$ 1.4])
  }),
  [*Cross-sections the wind acts on*, all drawn to the same scale (mm). The wind load per metre is the pressure times the
   width facing the wind (the dimension line) times the drag factor. The sheet takes 150 mm for the mast, 55 mm for the tubes
   and the wire diameters 10.5 and 12.3 mm.],
)

#callout(kind: "note", title: "Findings from drawing the inputs")[
  + The *mast offset* (4.254 m, B30) is not used by any Drop Tube formula; it only enters the return-wire radial force on the
    other sheets. The sheet does not say whether it is measured from the mast axis or the mast face; the earlier report
    uses "mast face to centre of track", so I assumed that (track centre 4.329 m from the mast axis). Nodes 5 and 12, where
    v4 applies the radial and wire-wind loads, are at X = 3.0 m, 1.3 m short of that line; only node 11 (X = 4.5 m) is near it.
    Which STAAD nodes carry the messenger and the contact wire is not stated in the sheet.
  + The span, versine and stagger are the *same for the messenger and the contact wire*; the sheet does not give the messenger
    its own stagger.
  + Cantilever tube diameters (55 mm and 42 mm in the model) are not an input to the sheet's wind load: the "Cantilever" row
    uses a fixed 55 mm.
]


#callout(kind: "idea", title: "How to read the units in the sheet")[
  The sheet works in N and N/m, then divides by 1000 to give kN for STAAD. A force per metre on a member stays per metre
  (kN/m); a force on a wire is multiplied by the span to give a point load at the support (kN).
]

= Check A: Conductor weight

#roadmap([Mass per metre of both wires], [Times 1.05 allowance], [Times the span], [Compare with the STAAD model])

== What and why
The two wires hang from the cantilever. Their weight over half a span each side acts as a vertical point load at the support,
and it is a *permanent load* (EN 50119 6.2.2).

== Governing rule
#clause("6.2.2", a: "EN 50119", b: "") Permanent loads include the self-weight of supports, cantilevers, equipment and conductors.
The sheet's rule: $W = (w_"MW" + w_"CW") g dot 1.05 dot l$, where the factor 1.05 stands for droppers and clamps
(the sheet's own allowance; the dropper mass 0.089 kg/m is listed but not used).

== Worked numbers
#step("Weight per metre")[
  $ (0.596 + 0.952) times 9.80665 = #f3(dt.w_mw + dt.w_cw) "N/m" $
]
#step("With allowance, over one span")[
  $ W = #f3(dt.w_mw + dt.w_cw) times 1.05 times #dt.span / 1000 = #f4(dt.weight) "kN" $
  #sheet[D91 = #f4(dt.sheet_weight) kN]
]
== Verdict
#callout(kind: "warn", title: "Calculated, but not applied")[
  The STAAD column of the sheet gives 0.478 kN, yet the Drop Tube STAAD input (v4 to v8) has no vertical conductor load.
  Load case 1 is STAAD self-weight only and case 5 is the 0.56 kN man load. Either the conductor weight was left out
  of the model, or it is carried somewhere I cannot see. This is a real gap: roughly half a kilonewton vertical on a
  cantilever whose tip load is 0.56 kN.
]

= Check B: Radial force from conductor tension

#roadmap([Kiessling's formulas], [Sheet's formula], [Tangent track check], [Drop Tube worked numbers], [All sheets side by side])

== What and why
A wire that is not straight pulls sideways on its support. The bends come from the *stagger* (the wire zig-zags across
the track to spread pantograph wear) and from the *track curve*. The sideways pull is the "radial force"; it loads the
steady arm and the cantilever.

#fig(
  canvas(length: 1cm, {
    import draw: *
    // plan view: track centre line (dashed), wire polygon, support
    line((0, 0), (11, 0), stroke: (dash: "dashed", paint: luma(130)))
    content((11.3, 0), text(size: 8pt)[track])
    line((0, 0.35), (5.5, 0.9), (11, 0.35), stroke: 1.2pt + c-blue)
    circle((5.5, 0.9), radius: 0.09, fill: c-blue)
    content((5.5, 1.35), text(size: 8pt)[support $i$])
    line((5.5, 0.9), (5.5, 2.2), mark: (end: ">"), stroke: 1.2pt + c-red)
    content((7.4, 2.0), text(size: 8pt, fill: c-red)[radial force $F_(R i)$])
    line((0, 0.35), (0, 0.35))
    line((2.75, -0.4), (8.25, -0.4), stroke: 0.5pt)
    content((5.5, -0.8), text(size: 8pt)[$l$ (span)])
    line((9.4, 0), (9.4, 0.6), mark: (start: ">", end: ">", scale: 0.5), stroke: 0.5pt)
    content((10.1, 0.3), text(size: 8pt)[$b_i$ stagger])
  }),
  [Plan view of a wire at a support. The two segments pull toward the neighbouring supports; their sideways parts add up to $F_(R i)$.],
)

== Governing rule
#clause("4.1.5", a: "Kiessling", b: "") pp. 188 to 190, with the sign rule "positive when it acts toward the pole".
For the stagger, with signs:
$ F_(R i) = H [ (b_i - b_(i-1)) / l_i + (b_i - b_(i+1)) / l_(i+1) ] quad (4.6) $
For a zig-zag of $plus.minus b$ on a straight track this reduces to $F_R = 4 H b / l$ (4.7).
For a curve of radius $R$ and equal spans, $F_R = H l / R$ (4.11), and with a versine $f = l^2 / (8 R)$ this is $8 H f / l$.
The sheet writes both effects per side as
$ F_(R,"side") = H [ (b_"side" - b_"centre") / l + 4 f / l ] $
so the sum over both sides is Kiessling's Eq. (4.12). The curve part is identical to (4.11); the stagger part is
Kiessling's with the opposite sign convention for $b$.

== Worked numbers
#step("Check on tangent track, sheet Tan(W30)")[
  $ F_R = 4 H b / l = 4 times 12 times 0.23 / 63 = #f4(dt.tan_radial_kiess) "kN" $
  #sheet[C45 = #f4(dt.tan_radial_sheet) kN]  *Match.*
]
#step("Drop Tube: curve part")[
  $ R_"eq" = l^2 / (8 f) = #dt.span^2 / (8 times #dt.versine) = #f1(dt.radius_eq) "m" $
  $ F_"curve" = H l / R_"eq" = #dt.t times #dt.span / #f1(dt.radius_eq) = #f3(dt.radial_curve) "kN" $
]
#step("Drop Tube: stagger part and total")[
  Left: $(0.30 - 0.35)/30 = -0.00167$; right: $(0.35 - 0.35)/30 = 0$. Stagger part $= 11 times (-0.00167) = -0.018$ kN.
  $ F_R = #f3(dt.radial_curve) - 0.018 = #f3(dt.radial_sheet) "kN" $
  #sheet[C36 = #f3(dt.sheet_radial) kN, left 0.451 + right 0.469]  *Match.*
]
== Verdict
#callout(kind: "warn", title: "Three things to confirm")[
  + *Equivalent radius.* A 30 m span with $f$ = 0.32 m is a curve of about #f1(dt.radius_eq) m, not 600 m. The sheet is labelled
    "R < 600", which is true, so the sheet is the tight-curve bucket. Confirm that 30 m and 0.32 m are the intended limiting case.
  + *Sign of the stagger.* Kiessling adds the stagger part with its own sign (positive towards the pole at a push-off support).
    With the push-off sign the total would be #f3(dt.radial_kiess) kN (+4 %), with the sheet's sign #f3(dt.radial_sheet) kN.
    The difference is small here because the stagger inputs are nearly equal. On a curve the stagger either adds to or reduces the
    curve force depending on whether the support is push-off or pull-off; the sheet does not distinguish.
  + *Non-alternating stagger.* 0.30 / 0.35 / 0.35 m is not a zig-zag. On a real line the stagger alternates in sign, which
    would add about $4 H b / l$ = #f3(4 * dt.t * 0.35 / dt.span) kN on top of the curve force.
]

== All case sheets side by side
#let radial-note(s) = {
  if s.name == "R600(W30) Droptube" { [stagger not alternating; V = 26 not 30] }
  else if s.name == "Tan(W35)" { [stagger 0.23 / 0.23 / 0.35 not alternating; header says 30 m/s but 35 m/s is used] }
  else { [] }
}
#table(
  columns: (auto, auto, auto, auto, auto, auto, auto, auto, 1fr),
  align: (left, right, right, right, left, right, right, right, left),
  fill: (_, r) => if r == 0 { c-blue } else if calc.odd(r) { c-grey } else { white },
  table.header(..([Sheet], [$l$ m], [$f$ m], [$R_"eq"$ m], [Stagger m], [$H$ kN], [$V$ m/s], [$F_R$ kN], [Note]).map(t => text(fill: white, size: 8pt, weight: "bold", t))),
  ..sheets.map(s => (
    text(size: 8pt, s.name), text(size: 8pt, str(s.span)), text(size: 8pt, str(s.versine)),
    text(size: 8pt, if s.radius == none { [-] } else { str(s.radius) }),
    text(size: 8pt, [#s.stag.at(0) / #s.stag.at(1) / #s.stag.at(2)]), text(size: 8pt, str(s.t)),
    text(size: 8pt, if s.v_used != s.v_hdr { [*#s.v_used* (hdr #s.v_hdr)] } else { str(s.v_used) }),
    text(size: 8pt, f3(s.radial_sheet)), text(size: 8pt, radial-note(s)))).flatten(),
)
The sheet's $F_R$ equals my recomputation for all 13 sheets. The tension is 12 kN on most sheets but 11 kN on Tan(W35) and the
Drop Tube sheet. The label says "Tension @ 15 #sym.degree C" while the note beside the input says "max": the sheet uses one tension
for every case, so wind-induced changes in tension (EN 50119 6.3.1.3) are not represented.

= Check C: Dynamic wind pressure

#roadmap([EN 50119 equation (6)], [Sheet's equation], [Effect of the gust factor], [26 m/s versus 30 m/s])

== What and why
Wind speed is turned into a pressure on the structure; every wind load in the sheet is this pressure times an area and a
drag factor. A wrong pressure scales every wind load.

== Governing rule
#clause("6.2.4.2 eq. (6)", a: "EN 50119", b: "")
$ q_K = 1/2 G_q G_t rho V_R^2 $
$G_q$ = 2.05 for contact lines about 10 m high; $G_t$ = 1.0 in open terrain; $rho$ = 1.225 kg/m#super[3];
$V_R$ is the reference speed at 10 m, averaged over 10 minutes, with the return period of the purchaser specification.
The standard adds: "in many countries stipulations for the dynamic wind pressures exist which take into consideration the
gust response factor ... These data can be used". So a national gust-inclusive pressure may replace eq. (6).

The sheet uses $q = 1/2 rho V^2$ with no $G_q G_t$.

== Worked numbers
#step("Pressure without and with the gust factor")[
  $ q(26) = 0.5 times 1.225 times 26^2 = #f2(dt.q26) thin "N/m"^2 quad (#f2(dt.q26g) "with" G_q) $
  $ q(30) = #f2(dt.q30) thin "N/m"^2 quad (#f2(dt.q30g)) , quad q(35) = #f2(dt.q35) quad (#f2(dt.q35g)) , quad q(40) = #f2(dt.q40) quad (#f2(dt.q40g)) $
  #sheet[C60 = #f2(dt.q26) N/m#super[2]]  *Match* (without $G_q$).
]

#fig(
  canvas(length: 1cm, {
    import draw: *
    let ys = ((26, dt.q26, dt.q26g), (30, dt.q30, dt.q30g), (35, dt.q35, dt.q35g), (40, dt.q40, dt.q40g))
    let sc = 5.2 / 2100
    line((0, 0), (10, 0))
    for (i, row) in ys.enumerate() {
      let x0 = i * 2.4 + 0.4
      rect((x0, 0), (x0 + 0.9, row.at(1) * sc), fill: c-blue.lighten(40%), stroke: none)
      rect((x0 + 1.0, 0), (x0 + 1.9, row.at(2) * sc), fill: c-amber.lighten(40%), stroke: none)
      content((x0 + 0.95, -0.4), text(size: 8pt)[#row.at(0) m/s])
      content((x0 + 0.45, row.at(1) * sc + 0.25), text(size: 7pt)[#calc.round(row.at(1))])
      content((x0 + 1.45, row.at(2) * sc + 0.25), text(size: 7pt)[#calc.round(row.at(2))])
    }
    content((1.5, 5.9), box(fill: c-blue.lighten(40%), width: 0.3cm, height: 0.3cm))
    content((3.9, 5.9), text(size: 8pt)[sheet: ½ #sym.rho $V^2$])
    content((6.0, 5.9), box(fill: c-amber.lighten(40%), width: 0.3cm, height: 0.3cm))
    content((8.6, 5.9), text(size: 8pt)[EN 50119 eq. (6), $G_q$ = 2.05])
    content((-0.8, 2.6), text(size: 8pt)[N/m#super[2]], angle: 90deg)
  }),
  [Dynamic pressure at the four wind speeds. The gap between the bars is the factor 2.05; it applies to every wind load below.],
)

== Verdict
#callout(kind: "warn", title: "Two open points")[
  + *Is the speed a gust speed?* If 30/35/40 m/s are 3-second gust speeds from a national table, the sheet is fine. If they are
    10-minute means, all wind loads (wires, mast, tubes) are low by 2.05. The previous report (35 m/s serviceability, 40 m/s
    resistance) does not say either. This is the single most important question for the loading.
  + *26 m/s.* The Drop Tube sheet's header says 30 m/s but its pressure cell uses 26 m/s ($q$ = 414 N/m#super[2] instead of 551).
    26 m/s is below both 35 and 40 m/s of the previous report. No reason is given. If 30 m/s was intended, all Drop Tube wind
    loads are 33 % low.
]

= Check D: Wind on the conductors

#roadmap([EN 50119 equation (8)], [Worked numbers], [Compare with STAAD])

== What and why
Wind blows on the wires; half of each adjacent span's load ends up on the support. The force acts at the wire attachment points.

== Governing rule
#clause("6.2.4.3 eq. (8)", a: "EN 50119", b: "")
$ Q_(w c) = q_K G_c d C_c ( (L_1 + L_2) / 2 ) cos^2 theta $
with $G_c$ = 0.75 ("widely accepted"), $C_c$ = 1.0 (recommended), and $theta$ = 0 in general. The sheet writes the same formula with
$cos(0)$ instead of $cos^2(0)$; both equal 1.

== Worked numbers
#step("Messenger wire")[
  $ Q = 414.05 times 0.75 times 0.0105 times 30 = #f4(dt.wire_mw_kn) "kN" $
  #sheet[D104 = #f4(dt.sheet_wind_mw) kN]  *Match.* With $G_q$: #f4(dt.wire_mw_g) kN.
]
#step("Contact wire")[
  $ Q = 414.05 times 0.75 times 0.0123 times 30 = #f4(dt.wire_cw_kn) "kN" $
  #sheet[D105 = #f4(dt.sheet_wind_cw) kN]  *Match.* With $G_q$: #f4(dt.wire_cw_g) kN.
]
== Verdict
#callout(kind: "ok")[
  Formula and coefficients agree with eq. (8). The result is only as good as the pressure (Check C). Droppers, clamps and
  insulators (eq. 9: $G_"ins"$ = 1.05, $C_"ins"$ = 1.2) are not added; the dropper wind load is computed on the Tangent sheets and not used.
]

= Check E: Wind on the mast and on the cantilever tubes

#roadmap([Mast, across and along track], [Cantilever tubes], [What eq. (9) is])

== What and why
Wind on the structure is the pressure times drag factor times projected area, per metre of member.

== Governing rule
#clause("6.2.4.7 eq. (11), Table 13", a: "EN 50119", b: "") $Q_"w,str" = q_K G_"str" C_"str" A_"str"$ with $G_"str"$ = 1.0 and
$C_"str"$ = 0.7 (circular), 1.4 (square or rectangular, and H profiles). Cantilevers are summed element by element
(#clause("6.2.4.5", a: "EN 50119", b: "")).

== Worked numbers
#step("Mast SHS 150 (across and along, same width)")[
  $ 0.150 times 1.4 times #f2(dt.q26) = #f2(dt.shs_nm) "N/m" $
  #sheet[F68 = #f2(dt.sheet_shs) N/m]  *Match.* $C_"str"$ = 1.4 is correct for a square section. With $G_q$: #f2(dt.shs_nm_g) N/m.
]
#step("Cantilever tube 55 mm, along track")[
  Sheet: $0.055 times 1.05 times 1.2 times #f2(dt.q26) = #f3(dt.tube_sheet_nm) "N/m"$ #sheet[B112 = #f3(dt.sheet_tube) N/m]
  EN 50119: $0.055 times 0.7 times #f2(dt.q26) = #f3(dt.tube_en_nm) "N/m"$ (with $G_q$: #f3(dt.tube_en_g_nm) N/m).
]
== Verdict
#callout(kind: "warn", title: "The tube row uses insulator coefficients")[
  Equation (9) for insulators and fittings has $G_"ins"$ = 1.05 and $C_"ins"$ = 1.2. These are exactly the factors in the sheet's
  cantilever row (1.05 and 1.2), whereas a circular tube is $C_"str"$ = 0.7 with $G_"str"$ = 1.0. The sheet's value is
  #f2(dt.tube_sheet_nm / dt.tube_en_nm) times the eq. (11) value, so it is conservative without the gust factor, and about
  12 % low if the gust factor is applied to the EN value ($#f3(dt.tube_sheet_nm) < #f3(dt.tube_en_g_nm)$). The row is also
  applied with a 55 mm diameter to every member of the cantilever, including the 42 mm arms and the wires (in the STAAD model).
  The sheet has no across-track wind on the cantilever tubes at all.
]

= Check F: Construction load and the load cases the sheet does not contain

#roadmap([Construction load], [EN 50119 load cases A to F])

== Worked numbers
#step("Man load")[
  The sheet uses 560 N (cell B117, also B24 as "Maintenance Load (Cantilever)") and 1000 N for a technician on a portal.
  EN 50119 6.2.8 recommends "at least 1.0 kN" for horizontal crossbeams of portals and "at least 2.0 kN for other types
  of structures, acting vertically", but allows omission where "appropriate working practices are adopted", to be
  stated in the purchaser specification.
]

#table(
  columns: (auto, 1fr, auto),
  fill: (_, r) => if r == 0 { c-blue } else if calc.odd(r) { c-grey } else { white },
  table.header(..([EN 50119 case], [Content], [In the sheet?]).map(t => text(fill: white, weight: "bold", t))),
  [A (6.3.1.2)], [Permanent loads plus conductor forces at the design and minimum temperature], [Partly: one tension per sheet, labelled 15 #sym.degree C],
  [B (6.3.1.3)], [Permanent plus wind, in the most unfavourable direction, with the increased conductor tension], [Wind in one direction; tension not increased],
  [C, D (6.3.1.4, 6.3.1.5)], [Ice; wind and ice (only if specified)], [No (not specified)],
  [E (6.3.1.6)], [Construction and maintenance load with reduced wind], [Man load only; no reduced wind],
  [F (6.3.1.7)], [Accidental: unintentional reduction of conductor forces (6.2.9)], [No],
)
The partial factors in the previous report (1.3 on permanent, variable and wind loads) agree with Table 15 of the standard;
the sheet itself contains no factors, they are applied in the STAAD combinations.

= Check G: The roll-up sheet "Overall Cases"

#roadmap([What it links], [Broken and misaligned links], [Typed results])

== What and why
"Overall Cases" copies, for every case sheet, the numbers of its "APPLIED LOAD IN STAAD" block into one table so the
engineer can read across all combinations of speed and radius. It only helps if the links are right.

== Worked numbers
#step("Link audit")[
  I followed every link and compared the label in column A of the source row with the row label of "Overall Cases".
  198 of the 204 links are correct (the one cosmetic difference: Tan(W35) calls the REW row "REC"). The six that are not are all in the Drop Tube column:
  #table(
    columns: (auto, auto, 1fr),
    fill: (_, r) => if r == 0 { c-blue } else { white },
    table.header(..([Cell], [Row label], [Status]).map(t => text(fill: white, weight: "bold", t))),
    [F10, F11], [REW, ADSS (self weight)], [`#REF!` - the source rows were deleted],
    [F18, F19], [REW, ADSS (radial load)], [`#REF!`],
    [F25], [REW (wind across)], [links to D106, which is the row "Steel Mast (UB305x165x40)": text "No need"],
    [F26], [ADSS (wind across)], [links to D107, the row "C-channel (200x75x35x0.4)": text "No need"],
  )
  The Drop Tube sheet has no REW or ADSS wire (it only has MW and CW), so these cells should read "n/a", not an error.
]
#step("Typed results")[
  Rows 36 and 37 ("Max Bending Moment", "Displacement at top (L/C 11)") are typed numbers (for example 34.630 kNm
  and 7.188 mm for the Drop Tube column). They cannot be traced to a STAAD run and do not change when an input changes.
]
== Verdict
#callout(kind: "warn")[
  Treat "Overall Cases" as a read-only summary of the loads, not as a record of results. The Drop Tube column is not usable until
  the six cells are fixed; the case sheet itself is the reliable source.
]

= From the sheet to the STAAD model

#table(
  columns: (3.6cm, 4.6cm, 3.0cm, 1fr),
  fill: (_, r) => if r == 0 { c-blue } else if calc.odd(r) { c-grey } else { white },
  table.header(..([STAAD load], [Source cell in "R600(W30) Droptube"], [Value], [Status]).map(t => text(fill: white, weight: "bold", t))),
  [L1 self weight], [D92 to D96 ("Default": STAAD computes it)], [-], [OK],
  [Vertical conductor weight], [D91 (MW + CW, 1.05 allowance)], [0.478 kN], [*not in model*],
  [L2 radial, FX at nodes 5 and 12], [D99, D100 (MW and CW)], [0.920 kN each], [OK],
  [L3 wind across: mast GX], [D108 (SHS 150)], [0.0870 kN/m], [OK],
  [L3 wind across: FX at node 5, 12], [D104, D105 (MW, CW)], [0.0978 / 0.1146 kN], [OK],
  [L4 wind along: members 4 to 12 GZ], [D112 (cantilever tube, 55 mm #sym.times 1.05 #sym.times 1.2)], [-0.0287 kN/m], [OK, with caveat in Check E],
  [L4 wind along: mast GZ], [D114 (SHS 150)], [-0.0870 kN/m], [OK],
  [L5 construction, FY node 5], [D117], [-0.56 kN], [OK],
  [L6 "design wind pressure"], [none], [0.0621 / 0.0315 / 0.0176 kN/m], [*not from this sheet*; the tube and wire values equal 0.414 kN/m#super[2] times 76.1 mm and 42.4 mm, which are not the current diameters],
)
This answers four questions that were open in the earlier load audit: the 0.92 kN radial load comes from $H l / R$ with $H$ = 11 kN
(Check B); the conductor wind forces 0.0978 and 0.1146 kN come from eq. (8) (Check D); the 26 m/s is the sheet's pressure input
(Check C); and the missing vertical conductor load is a real omission from the model.

= Summary of checks

#let st(s) = if s == "ok" { text(fill: c-green, weight: "bold")[Matches] } else if s == "warn" { text(fill: c-amber, weight: "bold")[Query] } else { text(fill: c-red, weight: "bold")[Problem] }
#table(
  columns: (auto, 1fr, auto, auto),
  fill: (_, r) => if r == 0 { c-blue } else if calc.odd(r) { c-grey } else { white },
  table.header(..([Check], [Sheet versus code], [Arithmetic], [Method]).map(t => text(fill: white, weight: "bold", t))),
  [A conductor weight], [EN 50119 6.2.2: permanent load], st("ok"), st("warn"),
  [B radial force], [Kiessling 4.6, 4.7, 4.11, 4.12], st("ok"), st("warn"),
  [C wind pressure], [EN 50119 eq. (6)], st("ok"), st("bad"),
  [D wind on conductors], [EN 50119 eq. (8)], st("ok"), st("ok"),
  [E wind on structure], [EN 50119 eq. (11), Table 13], st("ok"), st("warn"),
  [F load cases], [EN 50119 6.3.1, 6.2.8], st("ok"), st("warn"),
  [G roll-up sheet], [internal consistency], st("bad"), st("bad"),
)

= Review notes

#table(
  columns: (1fr, 1fr, 1fr),
  fill: (_, r) => if r == 0 { c-blue } else if calc.odd(r) { c-grey } else { white },
  table.header(..([Observation], [Impact], [Action]).map(t => text(fill: white, weight: "bold", t))),
  [No $G_q G_t$ in the pressure; speeds not stated as gust or 10-min mean], [All wind loads could be 2.05 times too low], [Find the purchaser specification (KTMB) wind clause; state the basis on the sheet],
  [Drop Tube sheet uses 26 m/s under a "30 m/s" header], [Wind loads 33 % low versus 30 m/s], [Ask the author; set the speed to the specification value],
  [Stagger not alternating (Drop Tube, Tan(W35))], [Tan(W35) radial 0.038 kN versus 0.289 kN if zig-zag], [Confirm the stagger pattern; correct Tan(W35)],
  [Radial stagger sign not tied to push-off / pull-off], [Up to a few percent on tight curves; larger where stagger is large], [State the support type per sheet and use Kiessling's signs],
  [Tube wind row uses insulator factors; one 55 mm value for all members], [Conservative without $G_q$; wrong member sizes], [Use 0.7 #sym.times diameter per member; add across-track wind],
  [Conductor weight 0.478 kN not applied in STAAD], [Missing vertical load on the cantilever], [Add it as a load case at the wire attachment nodes],
  [One tension, no wind-induced tension change, no min-temperature or accidental case], [Cases A, B, F of EN 50119 incomplete], [Agree with KTMB which cases apply],
  [Overall Cases: four `#REF!`, two wrong links, typed results], [The Drop Tube column cannot be trusted], [Fix links; do not rely on typed results],
  [Tan(W35) header says 30 m/s but the sheet uses 35; crossbeam along-track uses the 30 m/s column], [Mixed pressures in one sheet], [Correct the header and cell B136],
)

== Questions for the author
+ Are 30, 35 and 40 m/s gust speeds (national table) or 10-minute means?
+ Why 26 m/s in the Drop Tube sheet?
+ What is the intended stagger pattern for the Drop Tube and Tan(W35) sheets, and are the supports push-off or pull-off?
+ Where does the 1.05 allowance on conductor weight and the 1.05 #sym.times 1.2 on the tube come from?
+ Which load cases of EN 50119 6.3.1 does the KTMB specification require?

#pagebreak()
= Appendix: clauses and references used

#table(
  columns: (auto, 1fr),
  fill: (_, r) => if r == 0 { c-blue } else if calc.odd(r) { c-grey } else { white },
  table.header(..([Reference], [Used for]).map(t => text(fill: white, weight: "bold", t))),
  [EN 50119:2009, 6.2.2], [Permanent loads],
  [6.2.4.2 eq. (6), (7)], [Dynamic pressure $q_K = 1/2 G_q G_t rho V_R^2$; $G_q$ = 2.05; $G_t$ = 1.0; $rho$ = 1.225],
  [6.2.4.3 eq. (8)], [Wind on conductors: $G_c$ = 0.75, $C_c$ = 1.0],
  [6.2.4.4 eq. (9)], [Insulators and fittings: $G_"ins"$ = 1.05, $C_"ins"$ = 1.2],
  [6.2.4.5], [Cantilevers: sum of element forces],
  [6.2.4.7 eq. (11), Table 13], [Structures: $G_"str"$ = 1.0, $C_"str"$ = 0.7 / 1.4],
  [6.2.8, 6.2.9], [Construction (1.0 / 2.0 kN) and accidental loads],
  [6.3.1.2 to 6.3.1.7], [Load cases A to F],
  [Kiessling, 4.1.5, Eqs. 4.4 to 4.12, pp. 188 to 190], [Radial force from stagger and curve],
  [Kiessling, conductor table], [DIN 48 201 70 mm#super[2] E-Cu: 10.5 mm, 0.596 kg/m (matches the messenger)],
)
The contact wire mass 0.952 kg/m and diameter 12.3 mm could not be matched to a row of the Kiessling table that I found; they are
treated as the sheet's inputs. The wire tensions (11 and 12 kN) and all geometry are the sheet's own inputs and are not
verified against a project drawing.

*Files.* Recalculation script: #raw("static-station-calc.py"); data generated into #raw("static-station-data.typ").
