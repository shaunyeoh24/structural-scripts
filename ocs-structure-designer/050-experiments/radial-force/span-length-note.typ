#import "@preview/cetz:0.4.2": canvas, draw

// ---------------------------------------------------------------- style
#let teal = rgb("#12807f")
#let blue = rgb("#1f6fb5")
#let purple = rgb("#8e44ad")
#let red = rgb("#d0392b")
#let ink = rgb("#14222e")
#let muted = rgb("#62768a")

#set page(paper: "a4", margin: (x: 18mm, top: 20mm, bottom: 18mm), numbering: "1",
  footer: context [#set text(8pt, fill: muted); What does the span length $l$ measure? #h(1fr) #counter(page).display()])
#set text(font: "Inter", size: 9.8pt, fill: ink)
#show math.equation: set text(font: "New Computer Modern Math")
#set par(justify: false, leading: 0.7em, spacing: 1em)
#set heading(numbering: "1.")
#show heading.where(level: 1): it => block(above: 2em, below: 0.9em, {
  set text(size: 14pt, weight: "bold", fill: ink)
  if it.numbering != none [#text(fill: teal)[#counter(heading).display(it.numbering)] #h(0.4em)]
  it.body
})
#show figure.caption: set text(size: 8.5pt, fill: muted)
#show figure: set block(above: 1.4em, below: 1.4em)

#let callout(title, body, color: teal) = block(width: 100%, inset: (x: 12pt, y: 10pt), radius: 5pt, fill: color.lighten(90%), stroke: (left: 3pt + color))[
  #text(weight: "bold", fill: color.darken(15%))[#title]\
  #body
]
#let step(n, title, body) = grid(columns: (24pt, 1fr), column-gutter: 8pt, row-gutter: 0pt,
  align(top, circle(radius: 9pt, fill: teal, stroke: none, align(center + horizon, text(9pt, weight: "bold", fill: white)[#n]))),
  [#text(weight: "bold")[#title]\ #body])
#let tbl(..a) = table(stroke: (x: none, y: 0.4pt + luma(200)), inset: (x: 8pt, y: 5pt), fill: (_, y) => if y == 0 { luma(243) } else { none }, ..a)

// ---------------------------------------------------------------- title
#block(width: 100%, inset: (x: 0pt, y: 0pt))[
  #text(8.5pt, weight: "bold", fill: teal, tracking: 0.1em)[SCRATCH NOTE · RADIAL FORCE CHECK]\
  #v(2pt)
  #text(22pt, weight: "bold")[What does the span length $l$ measure?]\
  #v(2pt)
  #text(11pt, fill: muted)[Chord, arc or plan distance, and what the difference does to the radial-force calculation. Written for a first or second year engineering reader.]
  #v(4pt)
  #line(length: 100%, stroke: 1.2pt + teal)
]

#callout("In one minute")[
  - $l$ is the *span length along the track axis*, i.e. the *arc*. On the Klang plan the chainage markers increase by exactly the quoted spans, and chainage follows the track axis, so a quoted span is an arc length.
  - The wire itself runs *straight* between supports, so it is slightly shorter: the *chord* $c$. Kiessling's derivation treats $c approx l$ because the radius $R$ is much larger than the span.
  - An exact (sine) form of $F_(R i)$ is given in Section 6 for use in a spreadsheet or lambda.
  - We work through a real span (31 m arc, 294 mm versine). The chord is only 7 mm shorter than the arc, and the radial force differs by 0.05 N out of 379 N (0.012 %).
]

= Words and symbols

#grid(columns: (1fr, 1fr), column-gutter: 14pt,
tbl(columns: (auto, 1fr), table.header[*Symbol*][*Meaning*],
  [$l$], [span length: the *arc* along the track axis between two supports (m)],
  [$R$], [radius of the curved track (m)],
  [$theta$], [angle the span turns through, in *radians* (rad)],
  [$c$], [chord: the straight wire from one support to the next (m)],
  [$e$], [lateral offset of a parallel track (m)],
),
tbl(columns: (auto, 1fr), table.header[*Symbol*][*Meaning*],
  [$h$], [versine: the gap between chord and arc at mid-span],
  [$H$], [tension in the contact wire (N)],
  [$F_"R"$], [radial force the wire puts on a support (N)],
  [$b$], [stagger: sideways offset of the wire from the track axis],
))

#callout("Radians, quickly", color: blue)[
  An angle in radians is *arc length divided by radius*: $theta = l / R$. A full circle is $2 pi$ rad = 360°, so 1 rad ≈ 57.3°. Radians make small-angle shortcuts work, which is why they appear everywhere below.
]

= Three lengths that sound the same

Picture one span on a curve of radius $R$. The two supports sit on the track curve, so you can measure between them in three ways.

#figure(
  canvas(length: 0.75cm, {
    import draw: *
    let R = 7
    let th = 62deg
    let a = th / 2
    let A = (-R * calc.sin(a), R * calc.cos(a))
    let B = (R * calc.sin(a), R * calc.cos(a))
    // construction lines
    line((0, 0), A, stroke: 0.6pt + luma(170)); line((0, 0), B, stroke: 0.6pt + luma(170))
    line((0, 0), (0, R), stroke: (paint: luma(190), dash: "dotted", thickness: 0.6pt))
    // arc
    arc((0, 0), start: 90deg - a, stop: 90deg + a, radius: R, anchor: "origin", stroke: 2pt + blue)
    // chord
    line(A, B, stroke: (paint: ink, dash: "dashed", thickness: 1.2pt))
    // versine
    line((0, R * calc.cos(a)), (0, R), stroke: 2pt + purple)
    // supports
    circle(A, radius: 0.12, fill: ink, stroke: none); circle(B, radius: 0.12, fill: ink, stroke: none)
    content((A.at(0) - 0.2, A.at(1) + 0.55), text(9pt)[support $i$])
    content((B.at(0) + 0.2, B.at(1) + 0.55), text(9pt)[support $i+1$])
    // labels
    content((0, R + 0.5), text(9pt, fill: blue, weight: "bold")[arc $l = R theta$ (along the track axis)])
    content((0.75, (R + R * calc.cos(a)) / 2 + 0.05), text(9pt, fill: purple, weight: "bold")[$h$])
    content((0, R * calc.cos(a) - 0.45), text(9pt, weight: "bold")[chord $c$ (straight wire)])
    content((-1.3, 3.3), text(9pt, fill: muted)[$R$]); content((1.3, 3.3), text(9pt, fill: muted)[$R$])
    // angle marker
    arc((0, 0), start: 90deg - a, stop: 90deg + a, radius: 1.5, anchor: "origin", stroke: 0.9pt + red)
    content((0, 2.0), text(9pt, fill: red, weight: "bold")[$theta$])
    circle((0, 0), radius: 0.07, fill: luma(120), stroke: none)
    content((0.5, -0.3), text(8pt, fill: muted)[centre of the curve])
  }),
  placement: auto,
  caption: [One span on a curve (angle exaggerated so the shapes are visible). Real spans turn through only a few degrees, so the three lengths are nearly equal.],
)

- *Arc $l$*: distance along the curved track axis. This is what a survey chainage measures, and what the layout plan quotes as the span.
- *Chord $c$*: the straight line between the supports. This is the direction the wire actually runs. It is shorter than the arc: $c = 2 R sin(theta \/ 2)$.
- *Plan distance*: both of the above projected onto the horizontal. Railways give chainage as plan distance, and the radial force is a horizontal force, so a gradient (say 1 in 50) changes lengths by only $1 - cos(1 \/ 50) approx 0.02 %$. We can ignore it.

The rest of this note asks: *how different are $c$ and $l$, and does it matter for the force?*

= Where the radial force comes from

On a straight track the wire just pulls along the track. On a curve the wire between two supports is a straight chord, but the track bends away from it. At each support the wire direction is turned sideways relative to the track direction. That sideways pull is the radial force.

#figure(
  canvas(length: 0.85cm, {
    import draw: *
    let R = 9
    let th = 52deg
    // centre at (0, R); support A at origin, track tangent along +x
    arc((0, R), start: -90deg, stop: -90deg + th, radius: R, anchor: "origin", stroke: 2pt + blue)
    let B = (R * calc.sin(th), R - R * calc.cos(th))
    // tangent at A
    line((-1.0, 0), (R * calc.sin(th) + 0.8, 0), stroke: (paint: luma(120), dash: "dashed", thickness: 0.9pt))
    content((-0.1, -0.5), text(8.5pt, fill: muted)[track direction at support $i$ (tangent)])
    // chord
    line((0, 0), B, stroke: (paint: ink, dash: "dashed", thickness: 1pt))
    circle((0, 0), radius: 0.12, fill: ink, stroke: none); circle(B, radius: 0.12, fill: ink, stroke: none)
    content((B.at(0) + 0.7, B.at(1) + 0.2), text(9pt)[support $i+1$])
    // angle between tangent and chord = theta/2
    arc((0, 0), start: 0deg, stop: th / 2, radius: 2.4, anchor: "origin", stroke: 1pt + red)
    content((2.95, 0.55), text(9pt, fill: red, weight: "bold")[$theta / 2$])
    // tension vector along chord
    let u = (calc.cos(th / 2), calc.sin(th / 2))
    let L = 4.2
    line((0, 0), (L * u.at(0), L * u.at(1)), stroke: 2.2pt + teal, mark: (end: "stealth", fill: teal))
    content((1.0, 2.35), text(9.5pt, fill: teal, weight: "bold")[$H$ (wire tension)])
    // components
    line((0, -1.2), (L * u.at(0), -1.2), stroke: 0.7pt + muted, mark: (end: "stealth", fill: muted))
    content((L * u.at(0) / 2, -1.55), text(8.5pt, fill: muted)[$H cos(theta / 2)$ along the track])
    line((L * u.at(0), 0), (L * u.at(0), L * u.at(1)), stroke: 2.2pt + purple, mark: (end: "stealth", fill: purple))
    content((4.3, 0.75), anchor: "west", text(9.5pt, fill: purple, weight: "bold")[$F_"R" = H sin(theta / 2)$])
    content((4.3, 0.3), anchor: "west", text(8.5pt, fill: purple)[sideways, towards the curve centre])
  }),
  caption: [At support $i$ the wire to support $i+1$ leaves at angle $theta \/ 2$ from the track direction (the _tangent-chord angle_ equals half the angle the arc subtends). Splitting $H$ into components gives the sideways force.],
)

Since $l$ is the arc, the angle the span turns through is *exactly* $theta = l \/ R$. One span therefore contributes a sideways force

$ F_"R,span" = H sin(theta / 2) quad "(exact)". $

Eq. (4.12) in Kiessling uses instead

$ F_"R,span" approx H dot theta / 2 = H dot l / (2 R) quad "(small-angle form)". $

The only step between the two is the replacement $sin x approx x$ with $x = theta \/ 2 = l \/ (2R)$. (Kiessling also writes $L_"sec" approx l$, i.e. chord $approx$ arc, which is the same idea seen from the length side.)

= The small-angle approximation

For a small angle $x$ (in radians), the sine and the angle itself are almost the same number. From the series $sin x = x - x^3 \/ 6 + dots$, the relative error of using $x$ in place of $sin x$ is about $x^2 \/ 6$.

#grid(columns: (1.1fr, 1fr), column-gutter: 16pt, align: horizon,
figure(
  canvas(length: 0.9cm, {
    import draw: *
    let X = 4.6; let Y = 4.0
    // axes
    line((0, 0), (X + 0.3, 0), mark: (end: "stealth", fill: ink, scale: 0.6)); line((0, 0), (0, Y + 0.3), mark: (end: "stealth", fill: ink, scale: 0.6))
    content((X + 0.2, -0.75), text(8.5pt)[$x$ (rad)]); content((0.35, Y + 0.5), text(8.5pt)[value])
    let sx = X / 1.2; let sy = Y / 1.2
    // y = x
    line((0, 0), (1.2 * sx, 1.2 * sy), stroke: (paint: muted, dash: "dashed", thickness: 1pt))
    // y = sin x
    line(..range(0, 61).map(i => { let x = i * 1.2 / 60; (x * sx, calc.sin(x) * sy) }), stroke: 2pt + teal)
    content((4.35, 4.1), text(8.5pt, fill: muted)[$y = x$])
    content((4.35, 3.1), anchor: "west", text(8.5pt, fill: teal, weight: "bold")[$y = sin x$])
    for t in (0.0, 0.4, 0.8, 1.2) { line((t * sx, 0), (t * sx, -0.1)); content((t * sx, -0.4), text(7.5pt)[#t]) }
    // practical zone
    rect((0, 0), (0.08 * sx, 0.08 * sy), fill: red.lighten(70%), stroke: 0.8pt + red)
    content((0.7, 1.1), anchor: "west", text(8pt, fill: red)[our spans live here])
    line((0.7, 1.0), (0.2, 0.2), stroke: 0.6pt + red, mark: (end: "stealth", fill: red, scale: 0.5))
  }),
  caption: [$sin x$ hugs the line $y = x$ near zero and falls away as the angle grows.],
),
tbl(columns: 3, align: (right, right, right), table.header[*$x$ (rad)*][*$sin x$*][*error of $x$*],
  [0.01], [0.009999833], [0.0017 %],
  [0.04], [0.039989334], [0.027 %],
  [0.10], [0.099833417], [0.17 %],
  [0.20], [0.198669331], [0.67 %],
  [0.50], [0.479425539], [4.3 %],
  [1.00], [0.841470985], [18.8 %],
))

Our supports have $x = theta \/ 2$ around 0.04, a few hundredths, right at the start of the curve where the two are indistinguishable for engineering purposes.

= Worked example: one span from the Klang plan

The Klang layout plan labels a span of *31 m* with a *versine of 294 mm*. Chainage on the plan follows the track axis, so the 31 m is the *arc* $l$. Let us find the radius and see how good the approximation is. Take the wire tension as $H = 10$ kN.

#figure(
  canvas(length: 0.9cm, {
    import draw: *
    let R = 9
    let a = 22deg          // half the angle between the two supports (curvature exaggerated)
    let ext = 11deg        // track continues beyond the supports
    let pt(r, ang) = (r * calc.sin(ang), r * calc.cos(ang))
    let arc-at(r, st) = arc((0, 0), start: 90deg - (a + ext), stop: 90deg + (a + ext), radius: r, anchor: "origin", stroke: st)
    arc-at(R, (paint: luma(236), thickness: 42pt, cap: "butt"))
    let n = int(calc.round(2 * (a + ext) / 1.9deg))
    for i in range(0, n + 1) {
      let ang = -(a + ext) + i * 2 * (a + ext) / n
      line(pt(R - 0.78, ang), pt(R + 0.78, ang), stroke: (paint: luma(150).transparentize(45%), thickness: 2.2pt, cap: "round"))
    }
    arc-at(R - 0.36, 1.1pt + luma(110).transparentize(25%))
    arc-at(R + 0.36, 1.1pt + luma(110).transparentize(25%))
    arc-at(R, (paint: blue.transparentize(10%), thickness: 0.9pt, dash: "dash-dotted"))
    let A = pt(R, -a); let B = pt(R, a)
    line(A, B, stroke: 1.6pt + ink)
    for (ang, lab, dx) in ((-a, [$i$], -0.55), (a, [$i+1$], 0.7)) {
      let m = pt(R + 2.0, ang)
      line(m, pt(R, ang), stroke: 0.9pt + muted)
      rect((m.at(0) - 0.17, m.at(1) - 0.17), (m.at(0) + 0.17, m.at(1) + 0.17), fill: ink, stroke: none)
      circle(pt(R, ang), radius: 0.09, fill: ink, stroke: none)
      content((m.at(0) + dx, m.at(1) + 0.3), text(9.5pt, weight: "bold")[support #lab])
    }
    // versine
    let mid = (0, R * calc.cos(a))
    line(mid, (0, R), stroke: 2.2pt + purple)
    content((1.35, R * calc.cos(a) + 0.4), frame: "rect", fill: white, stroke: none, padding: 2pt, text(9pt, fill: purple, weight: "bold")[$h = 294$ mm])
    content((0, R * calc.cos(a) - 0.32), text(8.5pt, fill: ink)[wire: chord $c$])
    // arc dimension (the span l) just inside the track
    let rd = R - 1.55
    arc((0, 0), start: 90deg - a, stop: 90deg + a, radius: rd, anchor: "origin", stroke: 0.8pt + ink, mark: (start: "stealth", end: "stealth", fill: ink, scale: 0.55))
    for sg in (-1, 1) { line(pt(R - 0.8, sg * a), pt(rd - 0.15, sg * a), stroke: 0.5pt + muted) }
    content((0, rd * calc.cos(a) - 0.65), text(9.5pt, weight: "bold")[span $l = 31$ m (arc along the track axis)])
    line((0, rd * calc.cos(a) - 1.35), (0, rd * calc.cos(a) - 2.4), stroke: (paint: red, dash: "dashed", thickness: 0.9pt), mark: (end: "stealth", fill: red, scale: 0.6))
    content((0, rd * calc.cos(a) - 2.9), text(8.5pt, fill: red)[to the centre of the curve, $R approx 409$ m away])
    line((-4.6, R + 2.9), (-2.4, R + 2.9), stroke: 0.9pt + muted, mark: (end: "stealth", fill: muted, scale: 0.55))
    content((-1.15, R + 2.9), text(8.5pt, fill: muted)[chainage])
  }),
  caption: [Top-down sketch of the span: ballast, sleepers, the two rails, the track axis (dash-dot) and the straight wire between supports $i$ and $i+1$. The span $l$ is measured along the curved axis; the wire (chord) is a little shorter. Curvature and gauge are exaggerated; on the real track this 31 m span bends by only 4.3°.],
)

#step(1, "Read 31 m as the arc, 294 mm as the versine")[
  The span is measured along the track, so $l = 31$ m is the arc. The versine $h = 0.294$ m is the gap between the straight wire (the chord) and the track at mid-span (the purple bar above).
]
#v(6pt)
#step(2, "Find the radius: small-angle shortcut")[
  Kiessling's versine relation is $h = l^2 \/ (8 R)$. Rearranging:
  $ R = l^2 / (8 h) = 31^2 / (8 times 0.294) = 961 / 2.352 = 408.59 "m". $
]
#v(6pt)
#step(3, "Find the radius: exact geometry")[
  Take half of the span as a right-angled triangle (figure below): hypotenuse $R$, vertical side $R - h$. The angle at the centre is $theta \/ 2 = l \/ (2R)$, so $R - h = R cos(theta \/ 2)$, i.e.
  $ h = R (1 - cos(l / (2 R))) . $
  There is no neat rearrangement for $R$, so refine the shortcut. Expanding the cosine, $1 - cos x = x^2 \/ 2 - x^4 \/ 24 + dots$, gives $h = l^2 \/ (8R) dot (1 - theta^2 \/ 48)$, so
  $ R = 408.59 times (1 - 0.07587^2 / 48) = 408.59 times (1 - 0.00012) = 408.54 "m". $
  Check: $408.54 times (1 - cos(31 \/ 817.08)) = 408.54 times 0.00071964 = 0.2940$ m ✓.
]

#figure(
  canvas(length: 0.9cm, {
    import draw: *
    let R = 6
    let a = 50deg
    let A = (-R * calc.sin(a), R * calc.cos(a)); let B = (R * calc.sin(a), R * calc.cos(a))
    line((0, 0), (0, R), stroke: 1.4pt + teal)
    line((0, 0), B, stroke: 1.4pt + blue)
    line((0, R * calc.cos(a)), B, stroke: 1.4pt + ink)
    line((0, R * calc.cos(a)), (0, R), stroke: 2pt + purple)
    arc((0, 0), start: 90deg - a, stop: 90deg + a, radius: R, anchor: "origin", stroke: (paint: luma(190), thickness: 0.8pt))
    arc((0, 0), start: 90deg - a, stop: 90deg, radius: 1.6, anchor: "origin", stroke: 0.9pt + red)
    rect((0, R * calc.cos(a)), (0.35, R * calc.cos(a) + 0.35), stroke: 0.6pt + muted)
    circle(B, radius: 0.1, fill: ink, stroke: none)
    content((-0.9, R * calc.cos(a) / 2), text(9pt, fill: teal, weight: "bold")[$R - h$])
    content((B.at(0) / 2 + 0.7, B.at(1) / 2 - 0.15), text(9pt, fill: blue, weight: "bold")[$R$])
    content((B.at(0) / 2, R * calc.cos(a) + 0.4), text(9pt, weight: "bold")[$c \/ 2$])
    content((0.65, (R + R * calc.cos(a)) / 2), text(9pt, fill: purple, weight: "bold")[$h$])
    content((0.55, 2.0), text(9pt, fill: red, weight: "bold")[$theta \/ 2$])
    content((-0.1, -0.35), text(8pt, fill: muted)[centre])
  }),
  caption: [Half the span as a right-angled triangle. Its angle at the centre is $theta \/ 2$, so $R - h = R cos(theta \/ 2)$ and the half-chord is $c \/ 2 = R sin(theta \/ 2)$.],
)

#step(4, "Find the angle and the chord")[
  Because $l$ is the arc, $theta = l \/ R$ is exact:
  $ theta = 31 / 408.54 = 0.07588 "rad" (4.348 degree). $
  The straight wire is the chord:
  $ c = 2 R sin(theta / 2) = 2 times 408.54 times sin(0.03794) = 30.9926 "m". $
  So the wire is *0.0074 m shorter* than the arc: $0.0074 \/ 31 = 0.024 %$. This matches the series estimate $theta^2 \/ 24 = 0.0759^2 \/ 24 = 0.024 %$.
]
#v(6pt)
#step(5, "Compare the radial force")[
  Exact: $F_"R,span" = H sin(theta \/ 2) = 10 000 times sin(0.03794) = 379.31$ N.\
  Small-angle (the toy): $H l \/ (2 R) = 10 000 times 31 \/ (2 times 408.59) = 379.35$ N.
]

#figure(
  tbl(columns: 4, align: (left, right, right, right), table.header[*Quantity*][*Small-angle*][*Exact*][*Difference*],
    [Radius $R$ (m)], [408.59], [408.54], [0.012 %],
    [Angle $theta$ (rad)], [0.07587], [0.07588], [0.012 %],
    [Wire length (m)], [31.000 (taken as $l$)], [30.9926 (chord)], [0.0074 m, 0.024 %],
    [Force per span, $H = 10$ kN], [379.35 N], [379.31 N], [0.046 N, 0.012 %],
  ),
  caption: [Everything agrees to better than 0.03 %. The shortcut costs about 0.05 N on a 379 N force.],
)

#callout("A trap when you check this by hand", color: red)[
  The difference you are looking for is only 7 mm over 31 m. If you round $theta$ to three significant figures (0.0759 instead of 0.07588), then $R theta$ moves by $408.54 times 0.00002 approx 0.008$ m, as large as the effect itself. Carry at least five significant figures, and compare the chord $2 R sin(theta \/ 2)$ with the arc $l$, not with a rounded $R theta$.
]

= The exact (sine) form of $F_(R i)$

Eq. (4.15) is a small-angle formula. If the track is known as arcs $l_k$ with versines $h_k$ (as on the layout plan), the same force can be computed without any of the small-angle steps. The idea is the one from Section 3: for each span, *add the angle* the wire makes with the track direction, then take the sine once.

*Per span $k$* (the span before support $i$ is $k = i$, the one after is $k = i+1$):
#step(1, "Radius from arc and versine")[
  Solve $h_k = R_k (1 - cos(l_k \/ (2 R_k)))$ for $R_k$. In terms of $theta_k = l_k \/ R_k$, iterate (2–3 steps are enough)
  $ theta_k <- (8 h_k \/ l_k) / (1 - theta_k^2 \/ 48), quad "starting from" theta_k = 8 h_k \/ l_k . $
]
#v(4pt)
#step(2, "Chord")[
  $c_k = 2 R_k sin(theta_k \/ 2) = (2 l_k \/ theta_k) sin(theta_k \/ 2)$. This is the straight wire length.
]
#v(4pt)
#step(3, "Stagger angle")[
  $alpha_k = arctan(Delta b_k \/ c_k)$, with $Delta b_i = b_i - b_(i-1)$ for the span before and $Delta b_(i+1) = b_i - b_(i+1)$ for the span after.
]
#v(4pt)
#step(4, "Force")[
  The wire leaves the support at angle $theta_k \/ 2 + alpha_k$ from the track direction, so the sideways force from span $k$ is $H sin(theta_k \/ 2 + alpha_k)$.
]

#block(width: 100%, inset: 12pt, radius: 5pt, fill: teal.lighten(90%), stroke: 1pt + teal)[
  #text(weight: "bold", fill: teal.darken(15%))[Exact form (sine form, exact $R$)]
  $ F_(R i) = s_i H [ sin(theta_i / 2 + alpha_i) + sin(theta_(i+1) / 2 + alpha_(i+1)) ], quad theta_k = l_k / R_k, quad alpha_k = arctan(Delta b_k / c_k), quad c_k = 2 R_k sin(theta_k / 2) . $
  Signs as in the playground: $R_k$ is positive when the support is on the inside of the curve, $b$ is signed, and $s_i = +1$ ($-1$) for a support on the left (right) of the track. Positive $F_(R i)$ is push-off.
]

*Link to Eq. (4.15).* For small angles $sin(x + y) approx x + y$, $theta_k \/ 2 = l_k \/ (2 R_k)$ and $alpha_k approx Delta b_k \/ l_k$, so the exact form collapses to
$ F_(R i) approx s_i H [ (b_i - b_(i-1)) / l_i + (b_i - b_(i+1)) / l_(i+1) + (l_i / R_i + l_(i+1) / R_(i+1)) / 2 ], $
which is the playground's current formula (Eq. 4.12, signed) and, with absolute values for the usual zig-zag, the book's Eq. (4.15). Compare with Kiessling's own route: he adds the two angles inside a cosine, $cos(alpha'' - alpha')$, where $alpha'' = 90 degree - theta \/ 2$, which equals $sin(theta \/ 2 + alpha')$.

*Check against Example 4.2* ($H = 10$ kN, $R = 2000$ m, $b = -0.3, 0.1, -0.3$ m, $l = 64, 53$ m; here $l$ is taken as the arc and no versines are given, so $R$ is used directly):

#figure(
  tbl(columns: 6, align: (left, right, right, right, right, right), table.header[*Span*][*$theta$ (rad)*][*chord $c$ (m)*][*$alpha$ (rad)*][*exact*][*small-angle*],
    [$i$ (64 m)],     [0.032],  [63.9973], [0.006250], [222.483 N], [222.500 N],
    [$i+1$ (53 m)],   [0.0265], [52.9984], [0.007547], [207.957 N], [207.972 N],
    [*Total $F_(R i)$*], [], [], [], [*430.441 N*], [*430.472 N*],
  ),
  caption: [The exact form gives 430.44 N against 430.47 N from Eq. (4.15) and the book's 430.5 N. The small-angle form is high by 0.03 N (0.007 %).],
)

For a lambda or spreadsheet the four steps are all you need: one short iteration per span, then two sines. The small-angle formula remains a perfectly good hand check.

= How big can the error get?

The error from the shortcuts is about $theta^2 \/ 24$ with $theta = l \/ R$. It grows with span and shrinks quickly as the radius grows.

#figure(
  canvas(length: 0.95cm, {
    import draw: *
    let W = 9.5; let Hh = 4.2
    let ymax = 2.5; let xmin = 100; let xmax = 1000
    let px(r) = (r - xmin) / (xmax - xmin) * W
    let py(e) = e / ymax * Hh
    // grid + axes
    for e in (0.5, 1.0, 1.5, 2.0, 2.5) { line((0, py(e)), (W, py(e)), stroke: 0.4pt + luma(220)); content((-0.45, py(e)), text(8pt, fill: muted)[#e %]) }
    for r in (100, 200, 400, 600, 800, 1000) { line((px(r), 0), (px(r), -0.1)); content((px(r), -0.4), text(8pt, fill: muted)[#r]) }
    line((0, 0), (W, 0)); line((0, 0), (0, Hh))
    content((W / 2, -1.0), text(8.5pt)[radius $R$ (m)]); content((-0.9, Hh + 0.35), text(8.5pt)[error (%)])
    let curve(l, col) = line(..range(0, 91).map(i => { let r = xmin + i * (xmax - xmin) / 90; (px(r), py(calc.pow(l / r, 2) / 24 * 100)) }), stroke: 1.8pt + col)
    curve(72, purple); curve(60, blue); curve(31, teal)
    content((px(215), py(1.75)), text(8.5pt, fill: purple, weight: "bold")[$l = 72$ m])
    content((px(300), py(1.1)), text(8.5pt, fill: blue, weight: "bold")[$l = 60$ m])
    content((px(470), py(0.42)), text(8.5pt, fill: teal, weight: "bold")[$l = 31$ m])
    circle((px(408.6), py(calc.pow(31 / 408.6, 2) / 24 * 100)), radius: 0.09, fill: red, stroke: none)
    content((px(620), py(0.62)), text(8pt, fill: red)[our Klang span: 0.024 %])
  }),
  caption: [Error of the small-angle forms against radius, for three span lengths. Below $R approx 300$ m with a long span the curves climb, but see the next section.],
)

== Why tight curves don't come with long spans

On a tight curve the span cannot be long, because the wire must stay within the pantograph's working width. The versine $h = l^2 \/ (8R)$ is how far the wire strays from the chord, so a designer limits it. Suppose (for illustration, not a code value) we cap $h$ at 0.3 m. Then:

$ l_max = sqrt(8 R h), quad theta = l_max / R = sqrt(8 h / R), quad "error" approx theta^2 / 24 = h / (3 R). $

#figure(
  tbl(columns: 4, align: (right, right, right, right), table.header[*$R$ (m)*][*longest span $l_max$ (m)*][*$theta$ (rad)*][*error*],
    [100], [15.5], [0.155], [0.10 %],
    [200], [21.9], [0.110], [0.05 %],
    [300], [26.8], [0.089], [0.033 %],
    [500], [34.6], [0.069], [0.020 %],
    [1000], [49.0], [0.049], [0.010 %],
  ),
  caption: [With the versine capped at an illustrative 0.3 m, the small-angle error stays near or below 0.1 % even at $R = 100$ m.],
)

The error only becomes noticeable (a few percent) for combinations such as $R = 100$ m with $l = 70$ m, which the wire geometry rules out. The toy's sliders do allow it, so treat results there with care.

= Parallel lines and the line model

The line-definition prototypes give each support one chainage, shared by every line it serves. Chainage is measured along a reference alignment. A parallel track at offset $e$ (to the inside of the curve) follows a shorter path: its length per unit chainage is $(R - e) \/ R = 1 - e \/ R$.

#figure(
  canvas(length: 0.8cm, {
    import draw: *
    let R = 8; let e = 1.6; let a = 34deg
    for (r, col, lab) in ((R, blue, "reference line"), (R - e, teal, "parallel line, inside")) {
      arc((0, 0), start: 90deg - a, stop: 90deg + a, radius: r, anchor: "origin", stroke: 2pt + col)
    }
    for s in (-1, 1) { line((0, 0), (s * R * calc.sin(a), R * calc.cos(a)), stroke: (paint: luma(190), thickness: 0.6pt, dash: "dotted")) }
    content((-3.6, R + 0.3), text(8.5pt, fill: blue, weight: "bold")[reference: length $s = R theta$])
    content((0, R - e - 0.9), text(8.5pt, fill: teal, weight: "bold")[parallel line: length $(R - e) theta$])
    line((0.0, R - e), (0.0, R), stroke: 0.8pt + red, mark: (start: "stealth", end: "stealth", fill: red, scale: 0.5))
    content((0.55, R - e / 2), text(8.5pt, fill: red)[$e$])
    content((0, -0.4), text(8pt, fill: muted)[centre of the curve; same angle $theta$ for both lines])
  }),
  caption: [Two concentric tracks cover the same angle $theta$ but different lengths.],
)

#figure(
  tbl(columns: 4, align: (right, right, right, right), table.header[*$R$ (m)*][*offset $e$ (m)*][*length ratio*][*over 60 m*],
    [300], [4.2], [1.4 %], [0.84 m],
    [445], [4.2], [0.94 %], [0.57 m],
    [1000], [4.2], [0.42 %], [0.25 m],
  ),
  caption: [Length mismatch between a parallel line and the reference line, $e \/ R$.],
)

The radial force scales roughly with $l$, so it changes by the same fraction, under 1.5 % here. If it ever matters, each line can keep its own span length measured along its own axis.

= The assumption that matters more

At supports $i-1$ and $i+1$ the span beyond is not part of the data, so the toy assumes it repeats: same length, same curvature, stagger returning to $b_i$. That is a far larger approximation than anything in this note. The line model removes it once the neighbouring supports exist as real data with their own spans.

= Check your understanding

+ A span is quoted as 45 m (arc) with a versine of 0.20 m. Find $R$ with the shortcut and then with the exact relation. _(Shortcut: $45^2 \/ (8 times 0.2) = 1265.6$ m. Exact: $1265.6 times (1 - theta^2 \/ 48)$ with $theta = 0.03556$ gives $1265.59$ m.)_
+ For that span, how much shorter is the straight wire than the arc? _(About $l theta^2 \/ 24 = 45 times 0.03556^2 \/ 24 = 2.4$ mm.)_
+ On the Klang plan the chainage markers step by the quoted spans. Does the plan's span mean the chord or the arc, and why does it matter which you call $l$? _(The arc, because chainage runs along the track axis. If you instead read it as the chord, $R$ changes by about 0.012 % and the force by about 0.05 N, so the conclusion is the same but the definition should be stated.)_
