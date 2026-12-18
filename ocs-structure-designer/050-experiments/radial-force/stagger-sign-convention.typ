#import "@preview/cetz:0.4.2": canvas, draw

// ---------------------------------------------------------------- style
#let teal = rgb("#12807f")
#let blue = rgb("#1f6fb5")
#let purple = rgb("#8e44ad")
#let red = rgb("#d0392b")
#let ink = rgb("#14222e")
#let muted = rgb("#62768a")

#set page(paper: "a4", margin: (x: 18mm, top: 20mm, bottom: 18mm), numbering: "1",
  footer: context [#set text(8pt, fill: muted); Stagger sign convention #h(1fr) #counter(page).display()])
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


// ---------------------------------------------------------------- helpers
#let green = rgb("#2e8b57")
#let orange = rgb("#d9822b")
#let node(p, col: ink, r: 0.13) = draw.circle(p, radius: r, fill: col, stroke: none)
#let mast(p) = draw.rect((p.at(0) - 0.2, p.at(1) - 0.2), (p.at(0) + 0.2, p.at(1) + 0.2), fill: ink, stroke: none)
#let arrow(a, b, col: red, w: 1.4pt) = draw.line(a, b, stroke: w + col, mark: (end: ">", size: 0.22))
#let chip(t, col: teal) = box(fill: col.lighten(88%), stroke: 0.6pt + col, radius: 3pt, inset: (x: 5pt, y: 2.5pt), text(8.5pt, weight: "bold", fill: col.darken(10%))[#t])

// One plan view of three supports on a LEFT-hand curve (centre of the curve above the page, facing +chainage = right).
// flip = view the same ground from the opposite direction of travel (rotate the picture 180 degrees).
#let plan(flip: false, mastside: "left", ylab: ("", "", ""), extra: none) = canvas(length: 0.62cm, {
  import draw: *
  let sgn = if flip { -1 } else { 1 }
  let P(x, y) = (sgn * x, sgn * y)
  let ax(x) = 0.04 * x * x                       // track axis (centre of curve is above)
  let yw = (0.9, -0.3, 0.9)                      // wire offset from the axis, left-positive (m, exaggerated)
  let xs = (-5, 0, 5)
  // rails
  for d in (-0.35, 0.35) {
    line(..range(0, 41).map(k => { let x = -6.5 + k * 13 / 40; P(x, ax(x) + d) }), stroke: 0.6pt + luma(190))
  }
  // axis
  line(..range(0, 41).map(k => { let x = -6.5 + k * 13 / 40; P(x, ax(x)) }), stroke: (paint: blue, dash: "dash-dotted", thickness: 0.9pt))
  // wire
  let w = xs.zip(yw).map(((x, y)) => P(x, ax(x) + y))
  line(..w, stroke: 1.5pt + ink)
  for (k, p) in w.enumerate() { node(p) }
  // masts, all on the left (up) of the track when facing +chainage
  let my = if mastside == "left" { 2.6 } else { -2.6 }
  for x in xs { let p = P(x, ax(x) + my); mast(p); line(p, P(x, ax(x) + yw.at(xs.position(v => v == x)) + 0), stroke: (paint: luma(150), thickness: 0.6pt, dash: "dotted")) }
  // lateral labels
  for (k, x) in xs.enumerate() {
    content(P(x, ax(x) + yw.at(k) + if yw.at(k) > 0 { 0.65 } else { -0.7 }), text(8.5pt, weight: "bold", fill: red)[#ylab.at(k)])
  }
  // direction of travel
  let ty = -2.2
  line(P(-4, ty), P(4, ty), stroke: 1pt + muted, mark: (end: ">", size: 0.2))
  content(P(0, ty - 0.55), text(8pt, fill: muted)[direction of #if flip [travel (reversed): chainage decreases] else [chainage and travel →]])
  if extra != none { extra }
})

// ---------------------------------------------------------------- title
#block(width: 100%)[
  #text(8.5pt, weight: "bold", fill: teal, tracking: 0.1em)[SCRATCH NOTE · RADIAL FORCE CHECK]\
  #v(2pt)
  #text(22pt, weight: "bold")[Which way is positive stagger?]\
  #v(2pt)
  #text(11pt, fill: muted)[Pinning down one sign convention for the stagger $b$, the curve direction and the support side, so the line model and Kiessling's formula always agree. Written for a second year engineering reader.]
  #v(4pt)
  #line(length: 100%, stroke: 1.2pt + teal)
]

#callout("In one minute")[
  - A sign only matters because the formula adds *differences* of stagger. Get the sign of one $b$ wrong and a push-off support turns into a pull-off one.
  - Three sources use three different conventions: *Series 1 p. 7* (positive towards the centre of the curve), *Kiessling* (positive away from the mast) and the *Klang layout plan* (no signs at all, just geometry).
  - The playground today stores stagger as *positive to the right* when facing increasing chainage. That is the mirror image of the "positive on the left" idea.
  - *The force formula keeps the shape of the design notes* (stagger with $b$, curvature as radius or as versine). The new work only adds sign constants that depend on the mast side: $b = -s_i y$ for the stagger and a factor $c = s_i d$ in front of the curvature term (Section 5). $R$ and $h_f$ keep Kiessling's names and stay positive, as the plan gives them.
  - *Recommendation:* in the line model, store everything as *left / right when facing increasing chainage*: stagger, curve direction and mast side. This matches how the layout plan is drawn, and the direction a train runs in drops out of the problem (Section 4).
]

= What a sign has to do

The radial force comes from a very simple idea. The contact wire is a taut string with tension $H$. At support $i$ the wire is bent, so its two segments pull the wire sideways.

#figure(
  canvas(length: 0.62cm, {
    import draw: *
    let a = (-6, 1.5); let b = (0, -0.8); let c = (6, 1.5)
    line((-7.5, 0), (7.5, 0), stroke: (paint: blue, dash: "dash-dotted", thickness: 0.9pt))
    content((8.3, 0), text(8.5pt, fill: blue)[track axis])
    line(a, b, c, stroke: 1.6pt + ink)
    for p in (a, b, c) { node(p) }
    // lateral coordinates
    for (p, lab) in ((a, [$y_(i-1)$]), (b, [$y_i$]), (c, [$y_(i+1)$])) {
      line((p.at(0), 0), p, stroke: 0.8pt + purple, mark: (end: ">", size: 0.16))
    }
    content((-6.8, 0.8), text(9pt, fill: purple)[$y_(i-1)$]); content((-0.8, -0.35), text(9pt, fill: purple)[$y_i$]); content((6.8, 0.8), text(9pt, fill: purple)[$y_(i+1)$])
    // spans
    line((-6, -2.2), (0, -2.2), stroke: 0.7pt + muted, mark: (start: "|", end: "|", size: 0.12)); content((-3, -2.6), text(8.5pt, fill: muted)[$l_i$])
    line((0, -2.2), (6, -2.2), stroke: 0.7pt + muted, mark: (start: "|", end: "|", size: 0.12)); content((3, -2.6), text(8.5pt, fill: muted)[$l_(i+1)$])
    // force on node i
    arrow(b, (0, 2.6), col: red, w: 2pt)
    content((4.6, 2.9), text(9.5pt, fill: red, weight: "bold")[sideways force on the wire at $i$])
    // wire tension components
    arrow((-6, 1.5), (-4.5, 0.9), col: green, w: 1pt); content((-4.6, 1.65), text(8pt, fill: green)[$H$])
    arrow((6, 1.5), (4.5, 0.9), col: green, w: 1pt); content((4.6, 1.65), text(8pt, fill: green)[$H$])
    // lateral axis
    line((-8.5, -1.3), (-8.5, 2.3), stroke: 0.8pt + muted, mark: (end: ">", size: 0.16)); content((-8.5, 3.0), text(8pt, fill: muted)[+ lateral])
  }),
  caption: [Plan view. The wire at support $i$ sits at lateral offset $y_i$ from the axis; its neighbours sit at $y_(i-1)$ and $y_(i+1)$. The wire is pulled towards the straight line through its neighbours.],
)

For a wire segment that drifts sideways by $Delta y$ over a span $l$, the slope is tiny, so the sideways part of the tension is $H dot Delta y \/ l$ (the small-angle shortcut: $sin alpha approx tan alpha approx Delta y \/ l$). Adding the two segments:

$ F_"lateral" = H [ (y_(i-1) - y_i)/l_i + (y_(i+1) - y_i)/l_(i+1) ] $

The result is positive in whichever direction you called positive for $y$. Two things follow:

#callout("Why the sign convention is not optional", color: red)[
  + The bracket contains *differences* $y_(i-1) - y_i$. Flip the sign of $y_i$ alone and the answer changes size, not just sign.
  + To say whether the support _pushes_ or _pulls_, you must also know *which side of the track the mast is on*. A sideways force to the left is "towards the mast" for a left-hand mast and "away from it" for a right-hand one.
]

= Three sources, three conventions

#grid(columns: (1fr, 1fr), column-gutter: 26pt,
[
  #figure(
    canvas(length: 0.46cm, {
      import draw: *
      // straight: alternating
      let ys = (-0.7, 0.7, -0.7, 0.7)
      let xs = (-6, -2, 2, 6)
      line((-7.5, 0), (7.5, 0), stroke: (paint: blue, dash: "dash-dotted", thickness: 0.9pt))
      line(..xs.zip(ys).map(((x, y)) => (x, y)), stroke: 1.4pt + ink)
      for (x, y) in xs.zip(ys) { node((x, y)) }
      content((-8.2, 1.2), text(9pt, weight: "bold")[(−)]); content((-8.2, -1.2), text(9pt, weight: "bold")[(+)])
      for (x, y) in xs.zip(ys) { content((x, y + if y > 0 { 0.6 } else { -0.6 }), text(8pt, fill: red)[#if y > 0 [−0.23] else [+0.23]]) }
      content((0, -2.4), text(8.5pt, fill: muted)[straight: alternating, "−b₁ = +b₂"])
    }),
    caption: [(a) Series 1 p. 7, straight track, redrawn. The wire zig-zags ±0.23 m; "(+)" is simply the lower side of the sheet.],
  )
],
[
  #figure(
    canvas(length: 0.46cm, {
      import draw: *
      let ax(x) = -0.045 * x * x          // centre of the curve is BELOW (the "radius" side)
      let xs = (-6, 0, 6)
      line(..range(0, 31).map(k => { let x = -7.5 + k * 15 / 30; (x, ax(x)) }), stroke: (paint: blue, dash: "dash-dotted", thickness: 0.9pt))
      let ys = (1.1, -0.4, 1.1)
      let w = xs.zip(ys).map(((x, y)) => (x, ax(x) + y))
      line(..w, stroke: 1.4pt + ink)
      for p in w { node(p) }
      content((-8.4, 1.4), text(9pt, weight: "bold")[(−)]); content((-8.4, -2.0), text(9pt, weight: "bold")[(+)])
      content((0, -3.9), text(8.5pt, fill: muted)[centre of the curve is below])
      arrow((8.4, -1.0), (8.4, -2.8), col: orange, w: 1.2pt); content((8.4, -3.3), text(8pt, fill: orange)[radius])
      content((-6, 2.0), text(8pt, fill: red)[−0.35]); content((6, 2.0), text(8pt, fill: red)[−0.35]); content((0, -1.1), text(8pt, fill: red)[b₂])
    }),
    caption: [(b) Series 1 p. 7, curved track, redrawn. "(+)" is the side the *radius* points to, i.e. the inside of the curve. End supports sit at −0.35 m (outside).],
  )
])

#tbl(columns: (auto, 1fr, 1fr),
  table.header[*Source*][*What is positive?*][*Consequence*],
  [*Series 1, p. 7* \ (span length and stagger at catenary arrangement)],
  [Towards the *centre of the curve* ("radius" side). On straight track the sign is arbitrary and simply alternates.],
  [Depends on the curve: a left curve and a right curve flip left/right. Undefined as a rule on straight track.],
  [*Kiessling*, Eq. 4.12 \ (as used in the playground)],
  [In the formula the stagger enters as $b_i - b_(i-1)$ with the result positive _towards the mast_. That only works if $b$ is measured *away from the mast*.],
  [Sign of $b$ depends on which side the mast is, so every mast needs its own sign convention.],
  [*Klang layout plan* \ KVDT2-PTSB-S2-SYS-DP-LP-00010],
  [No sign. Values such as 230, 300 and 350 mm are written next to the mast, and the direction is shown by where the wire is drawn relative to the track.],
  [The input is naturally "a number and a side". That is the cleanest thing to copy.],
)

= Four ways to write the same wire

To compare conventions fairly, fix the ground first. Take a *left-hand curve* (its centre is on the left when facing increasing chainage), masts on the *left* (the inside of the curve), wire offsets from the axis of *0.30 m, 0.10 m and 0.30 m*: the outer two on the left, the middle one on the right. Spans $l_i = 64$ m and $l_(i+1) = 53$ m, radius 2000 m and $H = 10$ kN. These are the numbers of Kiessling Example 4.2.

#figure(
  plan(ylab: ("0.30 m left", "0.10 m right", "0.30 m left"), extra: {
    import draw: *
    content((0, 4.6), text(8.5pt, fill: muted)[masts on the left = inside of the curve (curve centre above the page)])
    content((7.4, 1.2), text(8pt, fill: muted)[left])
    content((7.4, -0.9), text(8pt, fill: muted)[right])
  }),
  caption: [The physical ground used throughout: the wire is on the mast side at the outer two supports and crosses to the far side at support $i$. Offsets are exaggerated.],
)

#tbl(columns: (1.4fr, 1.3fr, 1fr, 1fr),
  table.header[*Convention*][*Positive means…*][*$b_(i-1), b_i, b_(i+1)$*][*Needs curve / mast side?*],
  [*A.* Left of chainage], [wire on the *left* when facing increasing chainage], [$+0.30, −0.10, +0.30$], [neither],
  [*B.* Left of travel], [wire on the left when facing the *train's* direction], [Down: same as A \ Up: signs flip and order reverses], [needs the direction of each line],
  [*C.* Series 1], [wire towards the *centre of the curve*], [$+0.30, −0.10, +0.30$ (left curve)], [needs the curve side],
  [*D.* Kiessling], [wire *away from the mast*], [$−0.30, +0.10, −0.30$ (mast left)], [needs the mast side],
)

The same wire gets different numbers under A, C and D. D is exactly the set quoted in Example 4.2. A and C happen to agree here only because the curve is a left curve; mirror the curve and they part ways:

#show table: set text(8.7pt)
#tbl(columns: (1.5fr, 1.1fr, 1.1fr, 1.1fr, 0.8fr),
  table.header[*Ground*][*A*][*C*][*D*][*Result $F_R$*],
  [Left curve, mast left (inside). Wire 0.30 L, 0.10 R, 0.30 L], [$+0.30, −0.10, +0.30$], [$+0.30, −0.10, +0.30$], [$−0.30, +0.10, −0.30$], [*+430.5 N* \ push-off],
  [Right curve, mast left (outside). Same wire], [$+0.30, −0.10, +0.30$], [$−0.30, +0.10, −0.30$], [$−0.30, +0.10, −0.30$], [*−154.5 N* \ pull-off],
)

The second row is the same wire and mast with only the curve mirrored. The curvature term flips from +292.5 N to −292.5 N while the stagger term stays at +137.97 N, so the sum drops to −154.5 N. In convention A the wire values do not change at all; the curve direction is the only thing that changes, which is exactly what a layout plan shows.

= Does the train's direction matter?

Option B ("left of the direction of travel") sounds natural for an Up line and a Down line that run opposite ways. It does not belong in the force calculation, and the reason is a nice piece of symmetry.

#figure(
  grid(columns: (1fr, 1fr), column-gutter: 10pt,
    plan(ylab: ("+0.30", "−0.10", "+0.30")),
    plan(flip: true, ylab: ("−0.30", "+0.10", "−0.30")),
  ),
  caption: [The same ground viewed against the chainage direction (right): rotate the page by 180° and left becomes right. Every offset changes sign and the spans swap order, but nothing physical moved.],
)

Turn the page round and:
- the offsets $y$ change sign and the order of the supports reverses, so $(y_(i-1), y_i, y_(i+1)) = (+0.30, −0.10, +0.30)$ becomes $(−0.30, +0.10, −0.30)$ with spans $(53, 64)$;
- the mast changes from "left" to "right" and the curve from "left" to "right".

The force towards the mast depends only on the *offset away from the mast*, $b = -s dot y$ (Kiessling's $b$), where $s = +1$ if the mast is on the left and $-1$ if on the right. Both views give $b = (−0.30, +0.10, −0.30)$, so both give $+430.5$ N. The result is *invariant* under reversing the direction, which is what we need: a rule that needs the train direction would only add a way to make a mistake.

#callout("So the rule is…", color: teal)[
  Pick *one* reference direction per line, and use it for everything on that line. The natural choice is *increasing chainage*, because the model already stores chainage and the layout plan is drawn in that direction. Whether trains run with or against it never enters the force calculation.
]

= The sign chain used in the calculation

The design-notes formula is kept exactly as it is. For support $i$ with spans $l_i$ (before) and $l_(i+1)$ (after), the radial force towards the mast (positive = push-off) is

#align(center)[
#block(width: 92%, inset: (x: 12pt, y: 10pt), radius: 5pt, fill: luma(247), stroke: 0.6pt + luma(215))[
  *Radius form* \
  $ F_(R i) = H [ (b_i - b_(i-1))/l_i + (b_i - b_(i+1))/l_(i+1) ] + H/2 [ c_i l_i / R_i + c_(i+1) l_(i+1) / R_(i+1) ] $
  *Versine form* (the one we use) \
  $ F_(R i) = H [ (b_i - b_(i-1))/l_i + (b_i - b_(i+1))/l_(i+1) ] + 4 H [ c_i h_(f,i)/l_i + c_(i+1) h_(f,i+1)/l_(i+1) ] $
]]

The only thing added is two *signs that depend on which mast you are studying*: the stagger $b$ and the curve factor $c$. Everything else, including the names $R$ and $h_f$, is the same.

#tbl(columns: (1.1fr, 1.2fr, 2.4fr),
  table.header[*Quantity*][*Stored (convention A)*][*Oriented to the mast of support $i$ (used in the formula)*],
  [Stagger], [$y_k$ (+ = left), size $b$ and side], [$b_k = −s_i y_k$: positive *away* from the mast (Kiessling's $b$)],
  [Versine $h_f$ and radius $R$], [sizes only (always positive), $R = l^2\/(8 h_f)$; bend direction $d_k$ ($+1$ left, $-1$ right, $0$ straight)], [unchanged. The curve factor $c_k = s_i d_k$ goes in front: $+1$ if the mast is on the *inside* of the bend (the curve pulls the wire towards it), $-1$ if on the outside, $0$ on a straight],
  [Mast side], [$s_i = +1$ left, $−1$ right (facing increasing chainage)], [the multiplier in both conversions],
)

So moving from the stored data to the notes' formula needs two rules, $b_k = -s_i y_k$ and $c_k = s_i d_k$, applied with the mast side $s_i$ of the support under study to *all three* offsets and *both* spans. The radius form and the versine form agree because $h_f = l^2\/(8R)$ gives $4 H h_f \/ l = (H\/2)(l\/R)$. The playground's input window computes exactly this.

#callout("Definition of the stagger b", color: teal)[
  *$b_i$ is positive when the wire at support $i$ lies on the opposite side of the track axis from the mast of that support. It is negative when it lies on the same side as the mast, and zero on the axis.*

  The neighbours $b_(i-1)$ and $b_(i+1)$ follow the same rule and are always measured against the mast of support $i$, the one in focus, even though those supports have masts of their own. In symbols, $b = -s_i y$.
]

The sign of $b_i$ is therefore a statement about *where the wire is*, nothing more. It does not say by itself whether the support pushes or pulls. The four examples below use a straight track, spans of 50 m and $H = 10$ kN, with the mast above the track in every panel, so "towards the mast" is always up.

#let perm(bs, F, ttl, sub) = {
  let k = 0.011
  let xs = (-6.5, 0, 6.5)
  let P = xs.zip(bs).map(((x, b)) => (x, -b * k))
  let vee = P.at(1).at(1) < (P.at(0).at(1) + P.at(2).at(1)) / 2     // support i is the low vertex of the wire (else the high vertex)
  let nm = ($b_(i-1)$, $b_i$, $b_(i+1)$)
  align(center, stack(spacing: 5pt,
    text(9pt)[*#ttl*],
    canvas(length: 0.4cm, {
      import draw: *
      rect((-10, -6.2), (10, 8.6), stroke: none)
      line((-9.6, 0), (9.6, 0), stroke: (paint: blue, dash: "dash-dotted", thickness: 0.8pt))
      rect((-0.5, 5.2), (0.5, 6.2), fill: ink, stroke: none)
      content((0, 7.1), text(8pt, fill: muted)[mast of support $i$])
      line((0, 5.2), (0, P.at(1).at(1) + 0.2), stroke: (paint: luma(150), dash: "dotted", thickness: 0.7pt))
      line(..P, stroke: 1.5pt + ink)
      for (j, (q, b)) in P.zip(bs).enumerate() {
        circle(q, radius: 0.18, fill: ink, stroke: none)
        let above = if j == 1 { not vee } else { vee }          // labels sit on the outer side of the wire, clear of the black line
        let dx = if j == 1 { 4.4 } else { 0 }
        content((q.at(0) + dx, q.at(1) + if above { if j == 1 { 2.4 } else { 1.5 } } else { if j == 1 { -2.4 } else { -1.5 } }), text(8pt)[$#nm.at(j) = #(if b > 0 { "+" } else if b < 0 { "−" } else { "" })#calc.abs(b)$ mm])
      }
      let up = F > 0
      line((P.at(1).at(0), P.at(1).at(1)), (P.at(1).at(0), P.at(1).at(1) + if up { 2.8 } else { -2.8 }), stroke: 1.8pt + red, mark: (end: ">", size: 0.2))
    }),
    text(8pt, fill: muted)[#sub],
    text(8.5pt)[$F_(R i) = #(if F > 0 { "+" } else { "−" })#calc.abs(F)$ N],
  ))
}

#figure(
  grid(columns: (1fr, 1fr), inset: (x: 6pt, y: 8pt),
    stroke: (x, y) => (right: if x == 0 { 0.6pt + luma(215) }, bottom: if y == 0 { 0.6pt + luma(215) }),
    perm((-300, -100, -300), 80, [push-off, wire on the mast side], [$b_i < 0$, neighbours further out · not alternating]),
    perm((300, -100, 300), -160, [pull-off, wire on the mast side], [$b_i < 0$, neighbours on the far side · alternating]),
    perm((300, 100, 300), -80, [pull-off, wire on the far side], [$b_i > 0$, neighbours further out · not alternating]),
    perm((-300, 100, -300), 160, [push-off, wire on the far side], [$b_i > 0$, neighbours on the mast side · alternating]),
  ),
  caption: [Four permutations of (push-off or pull-off) and (wire on the mast side or the far side of the axis). The red arrow is the stagger force on the wire at support $i$. Panels (b) and (d) are the two alternating zigzags, mirror images of each other.],
)

How to read the four panels:
- *Wire on the mast side, push-off (a):* the wire at $i$ is nearer the axis than its neighbours, so it is pulled outwards, towards the mast. $b_i$ is negative, yet the support pushes.
- *Wire on the mast side, pull-off (b):* the wire at $i$ is on the mast side while both neighbours are on the far side, so it is pulled away from the mast. This is the alternating zigzag with $b_i$ negative.
- *Wire on the far side, pull-off (c):* $b_i$ is positive, yet the neighbours are even further out, so the wire is pulled away from the mast.
- *Wire on the far side, push-off (d):* the alternating zigzag with $b_i$ positive. The neighbours lie on the mast side, so the wire is pulled towards the mast.

#callout("What this means", color: blue)[
  The sign of $b_i$ gives the *position* of the wire. When the offsets *alternate* across the axis, there are two cases, one the mirror of the other, and the sign of $b_i$ does give the direction: $b_i > 0$ gives a stagger force towards the mast (push-off, panel d) and $b_i < 0$ gives one away from it (pull-off, panel b). When the offsets do *not* alternate (panels a and c), the sign of $b_i$ alone does not decide it: what matters is $b_i$ relative to its neighbours. Kiessling's absolute-value form (Eq. 4.15) covers the alternating cases, with push-off or pull-off chosen explicitly.
]

#callout("What the playground does today", color: orange)[
  Reading the code (and assuming the plan's horizontal axis runs with increasing chainage), the playground stores stagger as *positive to the right* (internally $b_"toy" = −y$; its "Away" button gives $+$ for a left mast) and keeps curvature as left-positive, with each support carrying its side $s$. It is correct and consistent, but it is the mirror of convention A. In the new line model I would store A (left-positive) and convert at the boundary, so the spreadsheet matches what an engineer reading the plan would write.
]

= What the line-definition inputs should look like

The layout plan shows geometry, not signs, so the inputs should do the same: *a size and a side*, with segmented left/right buttons like the push-off / pull-off switch.

#figure(
  {
    let seg(a, b, on) = box(stroke: 0.7pt + luma(190), radius: 4pt, clip: true, {
      box(fill: if on == 0 { teal } else { white }, inset: (x: 7pt, y: 3pt), text(8.5pt, weight: "bold", fill: if on == 0 { white } else { ink })[#a])
      box(fill: if on == 1 { teal } else { white }, inset: (x: 7pt, y: 3pt), text(8.5pt, weight: "bold", fill: if on == 1 { white } else { ink })[#b])
    })
    let num(v, u) = box(stroke: 0.7pt + luma(190), radius: 4pt, inset: (x: 7pt, y: 3pt), text(9pt)[#v #text(fill: muted)[#u]])
    block(width: 100%, inset: 10pt, radius: 6pt, fill: luma(247), stroke: 0.5pt + luma(220), grid(columns: (auto, 1fr, auto, auto), row-gutter: 9pt, column-gutter: 10pt, align: (left + horizon, left + horizon, left + horizon, left + horizon),
      text(9pt, weight: "bold")[Mast side], text(8pt, fill: muted)[facing increasing chainage], seg("Left", "Right", 0), [],
      text(9pt, weight: "bold")[Stagger $b$], text(8pt, fill: muted)[wire offset from the track axis], num("300", "mm"), seg("Left", "Right", 1),
      text(9pt, weight: "bold")[Span $l$], text(8pt, fill: muted)[arc along the track axis (chainage difference)], num("64.000", "m"), [],
      text(9pt, weight: "bold")[Versine $h$], text(8pt, fill: muted)[mid-ordinate of the span; curve direction], num("294", "mm"), seg("Curves left", "Curves right", 0),
    ))
  },
  caption: [Sketch of the per-support and per-span inputs. Everything is "left/right facing increasing chainage" and magnitudes are always positive. A zero versine means straight track and the direction button is disabled.],
)

== Open points to confirm

+ *Facing increasing chainage* is assumed to be the reference. If the alignment documents use the opposite direction for some line (for example Up Main measured from the other end), that line would need a "chainage runs the other way" flag.
+ *Kiessling's figure.* Example 4.2 adds the stagger term (+137.97 N) and the curve term (+292.5 N). Both being positive means the neighbours $i plus.minus 1$ lie on the mast side of node $i$, and the mast is inside the curve. I have taken that reading from the arithmetic; please check Fig. 4.7 shows the same side for the mast and for the −0.30 m offsets.
+ *Series 1 p. 7* puts the end supports at −0.35 m, on the outside of the curve. With a mast on the inside this makes the stagger force act _against_ the curve force, so the net is smaller. (Series 1 note 1 also sets a minimum contact wire radial load of 80 N.) The playground can already show that case, so no change is needed.



= Who depends on what

#v(-0.3em)
== Global and local stagger

The same wire offset can be written in two frames, and it helps to give them different names.

#tbl(columns: (1.1fr, 0.45fr, 1.7fr, 1.5fr),
  table.header[*Name*][*Symbol*][*Positive means…*][*M4 example* (mast right, wire 150 mm left)],
  [*Global stagger* \ (line frame)], [$y$], [to the *left* facing increasing chainage. The same for every mast on the line; it is what the plan shows and what the inputs store.], [$y_4 = +150$ mm],
  [*Local stagger* \ (mast frame): Kiessling's $b$], [$b = -s_i y$], [*away from the mast of the support under study*. It changes when you study a different support, because $s_i$ changes.], [$b_4 = +150$ mm \ (the wire is on the far side of M4's mast)],
)

The global value never changes. The local value $b$ is the global one re-expressed for the support you are calculating, using the mast side $s_i$ of _that_ support for _all three_ offsets.

== What each term depends on

#figure(
  canvas(length: 0.62cm, {
    import draw: *
    let box(x, y, w, t, col: ink, fill: white) = { rect((x, y), (x + w, y + 0.95), radius: 0.15, fill: fill, stroke: 0.8pt + col); content((x + w / 2, y + 0.48), text(8.5pt, fill: col)[#t]) }
    // inputs
    box(0, 7.6, 6.6, [mast side $s_i$], col: blue)
    box(0, 6.2, 6.6, [offsets $y_(i-1), y_i, y_(i+1)$], col: blue)
    box(0, 4.8, 6.6, [spans $l_i, l_(i+1)$], col: blue)
    box(0, 3.4, 6.6, [bends $d$, versines $h$], col: blue)
    // middle
    box(9, 6.9, 5.4, [mast-relative $b = -s_i y$], col: teal, fill: teal.lighten(90%))
    // terms
    box(16.4, 6.2, 4.6, [*stagger term*], col: green, fill: green.lighten(88%))
    box(16.4, 3.4, 4.6, [*curve term*], col: purple, fill: purple.lighten(88%))
    // output
    box(22.6, 4.8, 4.6, [*sign of $F_(R i)$*], col: red, fill: red.lighten(90%))
    content((24.9, 3.9), text(8pt, fill: muted)[+ push-off, − pull-off])
    let ar(a, b, c: muted) = line(a, b, stroke: 0.9pt + c, mark: (end: ">", size: 0.16))
    ar((6.6, 8.05), (9, 7.6)); ar((6.6, 6.65), (9, 7.3))
    ar((14.4, 7.4), (16.4, 6.9), c: green)
    ar((6.6, 5.25), (16.4, 6.45), c: green)
    ar((6.6, 3.9), (16.4, 3.9), c: purple)
    ar((3.3, 7.6), (18.7, 4.35), c: purple)
    ar((21, 6.6), (22.6, 5.6), c: red); ar((21, 3.9), (22.6, 5.1), c: red)
    content((11.7, 8.6), text(8pt, fill: teal)[needs all three $y$])
  }),
  caption: [Arrows show what feeds what. The stagger term needs *all three* local offsets and both span lengths. The curve term needs the bends and versines of *both* spans, and the mast side only once, as a multiplier.],
)

#grid(columns: (1fr, 1fr), column-gutter: 14pt,
[
  #figure(
    canvas(length: 0.5cm, {
      import draw: *
      let bs = (200, -200, 300); let ls = (60, 55)
      let sc = 0.075; let k = 0.016
      let P = ((-ls.at(0) * sc, bs.at(0) * k), (0, bs.at(1) * k), (ls.at(1) * sc, bs.at(2) * k))
      line((-5.4, 0), (4.8, 0), stroke: (paint: blue, dash: "dash-dotted", thickness: 0.7pt))
      line(P.at(0), P.at(2), stroke: (paint: luma(150), dash: "dashed", thickness: 0.8pt))
      line(..P, stroke: 1.5pt + ink)
      for q in P { circle(q, radius: 0.12, fill: ink, stroke: none) }
      line((0, P.at(1).at(1)), (0, P.at(1).at(1) + 2.0), stroke: 2pt + red, mark: (end: ">", size: 0.22))
      content((-3.6, P.at(0).at(1) + 0.7), text(8pt, fill: muted)[$b_(i-1) = +200$]); content((0, P.at(1).at(1) - 0.7), text(8pt, weight: "bold")[$b_i = -200$]); content((3.4, P.at(2).at(1) + 0.7), text(8pt, fill: muted)[$b_(i+1) = +300$])
      content((3.6, -1.6), text(8pt, fill: red, weight: "bold")[away from the mast])
      line((-5.4, -1), (-5.4, -4), stroke: 0.8pt + muted, mark: (end: ">", size: 0.14)); content((-5.4, -4.6), text(7.5pt, fill: muted)[mast])
    }),
    caption: [*M2.* $b_i$ is negative (the wire is on the mast side), yet the term is *away*: both neighbours lie further from the mast, so the wire is pulled towards the dashed chord.],
  )
],
[
  #figure(
    canvas(length: 0.5cm, {
      import draw: *
      let bs = (-300, 150, -230); let ls = (48, 52)
      let sc = 0.075; let k = 0.016
      let P = ((-ls.at(0) * sc, bs.at(0) * k), (0, bs.at(1) * k), (ls.at(1) * sc, bs.at(2) * k))
      line((-5.4, 0), (4.8, 0), stroke: (paint: blue, dash: "dash-dotted", thickness: 0.7pt))
      line(P.at(0), P.at(2), stroke: (paint: luma(150), dash: "dashed", thickness: 0.8pt))
      line(..P, stroke: 1.5pt + ink)
      for q in P { circle(q, radius: 0.12, fill: ink, stroke: none) }
      line((0, P.at(1).at(1)), (0, P.at(1).at(1) - 2.0), stroke: 2pt + red, mark: (end: ">", size: 0.22))
      content((-3.6, P.at(0).at(1) - 0.7), text(8pt, fill: muted)[$b_(i-1) = -300$]); content((0, P.at(1).at(1) + 0.7), text(8pt, weight: "bold")[$b_i = +150$]); content((3.9, P.at(2).at(1) - 0.7), text(8pt, fill: muted)[$b_(i+1) = -230$])
      content((3.4, 1.2), text(8pt, fill: red, weight: "bold")[towards the mast])
      line((-5.4, -1), (-5.4, -4), stroke: 0.8pt + muted, mark: (end: ">", size: 0.14)); content((-5.4, -4.6), text(7.5pt, fill: muted)[mast])
    }),
    caption: [*M4.* $b_i$ is positive (the wire is on the far side of the mast), yet the term is *towards*: both neighbours lie nearer the mast.],
  )
])

#callout("The two sign rules", color: teal)[
  + *Stagger term:* its sign is the sign of $ (b_i - b_(i-1))/l_i + (b_i - b_(i+1))/l_(i+1) $. It is positive (towards the mast) when the wire at $i$ is *further from the mast than the span-weighted position of its neighbours*. It is not the sign of $b_i$.
  + *Curve term:* its sign is the sign of $ c_i h_(f,i)/l_i + c_(i+1) h_(f,i+1)/l_(i+1) $, the _length-weighted_ sum of the two bends, each counted $+$ if the mast is inside it and $-$ if outside. If the two spans disagree, the larger one wins. A positive sum gives a curve term towards the mast.
  + *Type of support:* the sign of the sum of the two terms. Curvature only _suggests_ it: a mast inside a curve tends to push-off and one outside tends to pull-off, but a large stagger term can overturn that (M2 and M6 on the practice sheet).
]

#pagebreak()

// =========================================================================== PRACTICE SHEET
#set heading(numbering: none)
#block(width: 100%)[
  #text(8.5pt, weight: "bold", fill: teal, tracking: 0.1em)[PRACTICE SHEET · NO ANSWERS ON THIS PAGE]\
  #v(2pt)
  #text(20pt, weight: "bold")[Read the plan, decide the structure, calculate $F_(R i)$]\
  #v(2pt)
  #text(10.5pt, fill: muted)[A made-up stretch of line in the style of the Klang layout plan. It has eight masts, seven spans, both curve directions, masts on both sides and a straight section, so every sign case turns up at least once. Answers are on the answer sheet at the back.]
  #v(3pt)
  #line(length: 100%, stroke: 1.2pt + teal)
]

#callout("How the plan is drawn (the same way as the Klang plan: no signs)", color: blue)[
  - Look along the direction of *increasing chainage* (to the right on the page). *Left* is the side on your left.
  - Squares are masts. A dotted line runs to the dot where the wire is, and the red number beside that dot is the *stagger in mm*. Nothing says whether it is "plus" or "minus": read the side from the drawing.
  - Each span is labelled #text(fill: muted)[*arc length in m (versine in mm)*], as on the Klang plan. The track bends are *exaggerated about seven times*, and the stagger is exaggerated sideways, so only the *direction* of the bend and the *side* of the wire are reliable, not the angles.
  - $H = 10$ kN for the whole line. Use the shortcut forms (arc $l$ taken as the span, $h = l^2 \/ 8R$).
]

#let PLAN = canvas(length: 1cm, {
  import draw: *
  line((0.000,-1.080),(0.534,-1.080),(1.068,-1.080),(1.602,-1.080),(2.136,-1.080),(2.670,-1.080),(3.184,-1.076),(3.706,-1.056),(4.228,-1.020),(4.747,-0.968),(5.265,-0.901),(5.749,-0.818),(6.235,-0.700),(6.712,-0.550),(7.178,-0.368),(7.631,-0.154),(8.083,0.093),(8.518,0.357),(8.942,0.640),(9.353,0.940),(9.751,1.258),(10.098,1.555),(10.437,1.844),(10.775,2.132),(11.114,2.421),(11.452,2.710),(11.798,2.999),(12.146,3.269),(12.503,3.526),(12.870,3.769),(13.247,3.999),(13.549,4.165),(13.856,4.309),(14.171,4.432),(14.493,4.534),(14.839,4.618), stroke: 0.6pt + luma(185))
  line((0.000,1.080),(0.534,1.080),(1.068,1.080),(1.602,1.080),(2.136,1.080),(2.670,1.080),(3.135,1.083),(3.591,1.101),(4.046,1.132),(4.501,1.177),(4.954,1.237),(5.312,1.298),(5.656,1.381),(5.994,1.487),(6.324,1.616),(6.643,1.767),(7.003,1.964),(7.359,2.180),(7.705,2.411),(8.042,2.657),(8.367,2.917),(8.696,3.198),(9.035,3.487),(9.373,3.775),(9.712,4.064),(10.050,4.353),(10.442,4.681),(10.854,5.000),(11.277,5.304),(11.711,5.592),(12.155,5.863),(12.570,6.091),(13.005,6.294),(13.452,6.469),(13.910,6.614),(14.360,6.724), stroke: 0.6pt + luma(185))
  line((0.000,0.000),(0.267,0.000),(0.534,0.000),(0.801,0.000),(1.068,0.000),(1.335,0.000),(1.602,0.000),(1.869,0.000),(2.136,0.000),(2.403,0.000),(2.670,0.000),(2.915,0.000),(3.159,0.004),(3.404,0.011),(3.649,0.022),(3.893,0.037),(4.137,0.056),(4.381,0.078),(4.624,0.105),(4.867,0.134),(5.109,0.168),(5.320,0.200),(5.530,0.240),(5.739,0.287),(5.946,0.340),(6.150,0.401),(6.353,0.469),(6.553,0.543),(6.751,0.624),(6.946,0.712),(7.137,0.806),(7.341,0.915),(7.543,1.029),(7.742,1.147),(7.939,1.269),(8.133,1.395),(8.324,1.525),(8.512,1.660),(8.697,1.798),(8.880,1.941),(9.059,2.087),(9.228,2.232),(9.397,2.376),(9.567,2.521),(9.736,2.665),(9.905,2.810),(10.074,2.954),(10.244,3.098),(10.413,3.243),(10.582,3.387),(10.751,3.532),(10.934,3.688),(11.120,3.840),(11.308,3.989),(11.500,4.135),(11.693,4.277),(11.890,4.415),(12.089,4.550),(12.291,4.680),(12.495,4.807),(12.701,4.931),(12.879,5.032),(13.060,5.128),(13.243,5.218),(13.430,5.302),(13.620,5.379),(13.812,5.450),(14.006,5.515),(14.202,5.574),(14.400,5.626),(14.600,5.671), stroke: (paint: blue, dash: "dash-dotted", thickness: 0.8pt))
  line((0.000,-0.300),(2.670,0.300),(5.178,-0.277),(7.031,1.005),(9.283,1.825),(10.975,3.269),(12.477,5.321),(14.628,5.524), stroke: 1.4pt + ink)
  line((0.000,1.950), (0.000,-0.300), stroke: (paint: luma(150), thickness: 0.6pt, dash: "dotted"))
  circle((0.000,-0.300), radius: 0.08, fill: ink, stroke: none)
  rect((-0.170,1.780), (0.170,2.120), fill: ink, stroke: none)
  content((0.000,2.500), text(8.5pt, weight: "bold")[M1])
  content((0.000,-0.720), text(8pt, fill: red, weight: "bold")[200])
  line((2.670,1.950), (2.670,0.300), stroke: (paint: luma(150), thickness: 0.6pt, dash: "dotted"))
  circle((2.670,0.300), radius: 0.08, fill: ink, stroke: none)
  rect((2.500,1.780), (2.840,2.120), fill: ink, stroke: none)
  content((2.670,2.500), text(8.5pt, weight: "bold")[M2])
  content((2.670,0.720), text(8pt, fill: red, weight: "bold")[200])
  line((4.813,2.095), (5.178,-0.277), stroke: (paint: luma(150), thickness: 0.6pt, dash: "dotted"))
  circle((5.178,-0.277), radius: 0.08, fill: ink, stroke: none)
  rect((4.643,1.925), (4.983,2.265), fill: ink, stroke: none)
  content((4.729,2.639), text(8.5pt, weight: "bold")[M3])
  content((5.242,-0.692), text(8pt, fill: red, weight: "bold")[300])
  line((8.057,-0.913), (7.031,1.005), stroke: (paint: luma(150), thickness: 0.6pt, dash: "dotted"))
  circle((7.031,1.005), radius: 0.08, fill: ink, stroke: none)
  rect((7.887,-1.083), (8.227,-0.743), fill: ink, stroke: none)
  content((8.316,-1.398), text(8.5pt, weight: "bold")[M4])
  content((6.833,1.375), text(8pt, fill: red, weight: "bold")[150])
  line((10.325,0.604), (9.283,1.825), stroke: (paint: luma(150), thickness: 0.6pt, dash: "dotted"))
  circle((9.283,1.825), radius: 0.08, fill: ink, stroke: none)
  rect((10.155,0.434), (10.495,0.774), fill: ink, stroke: none)
  content((10.682,0.186), text(8.5pt, weight: "bold")[M5])
  content((9.555,1.505), text(8pt, fill: red, weight: "bold")[230])
  line((12.017,2.048), (10.975,3.269), stroke: (paint: luma(150), thickness: 0.6pt, dash: "dotted"))
  circle((10.975,3.269), radius: 0.08, fill: ink, stroke: none)
  rect((11.847,1.878), (12.187,2.218), fill: ink, stroke: none)
  content((12.374,1.630), text(8.5pt, weight: "bold")[M6])
  content((11.248,2.950), text(8pt, fill: red, weight: "bold")[230])
  line((11.732,6.623), (12.477,5.321), stroke: (paint: luma(150), thickness: 0.6pt, dash: "dotted"))
  circle((12.477,5.321), radius: 0.08, fill: ink, stroke: none)
  rect((11.562,6.453), (11.902,6.793), fill: ink, stroke: none)
  content((11.459,7.100), text(8.5pt, weight: "bold")[M7])
  content((12.269,5.686), text(8pt, fill: red, weight: "bold")[300])
  line((14.229,7.586), (14.628,5.524), stroke: (paint: luma(150), thickness: 0.6pt, dash: "dotted"))
  circle((14.628,5.524), radius: 0.08, fill: ink, stroke: none)
  rect((14.059,7.416), (14.399,7.756), fill: ink, stroke: none)
  content((14.125,8.126), text(8.5pt, weight: "bold")[M8])
  content((14.708,5.112), text(8pt, fill: red, weight: "bold")[100])
  content((1.335,-1.000), text(8pt, fill: muted)[60 (0)])
  content((3.969,-0.960), text(8pt, fill: muted)[55 (150)])
  content((6.467,-0.548), text(8pt, fill: muted)[48 (290)])
  content((8.696,0.569), text(8pt, fill: muted)[52 (200)])
  content((10.554,2.049), text(8pt, fill: muted)[50 (0)])
  content((12.269,3.459), text(8pt, fill: muted)[54 (180)])
  content((13.968,4.442), text(8pt, fill: muted)[46 (270)])
  line((0.2,-3.20), (5.2,-3.20), stroke: 1pt + muted, mark: (end: ">", size: 0.2))
  content((2.7,-3.60), text(8pt, fill: muted)[chainage increases →])
})

#figure(
  PLAN,
  caption: [Sample layout, loosely based on the chainage range K 33.9 to K 34.27 of the Klang plan. The numbers are invented for practice. Chainage runs left to right.],
)

#callout("Method card", color: teal)[
  + *Read.* For each mast write down its side and the wire side and size. For each span write down $l$, $h$ and the direction of the bend.
  + *Convert.* Store as convention A: $y_k$ ($+$ left), $s_k$ ($+1$ left mast), $d$ ($+1$ left bend, $-1$ right bend, $0$ straight).
  + *Orient to the mast.* For the support under study use $b_k = -s_i y_k$ (positive *away* from the mast) for *all three* offsets, and the curve factor $c_k = s_i d_k$ ($+1$ if the mast is on the *inside* of the bend, $-1$ outside, $0$ straight) for both spans.
  + *Predict.* Is the wire node pulled towards or away from the mast by the stagger? by the curve? Guess the sign before calculating.
  + *Calculate.* $F_(R i) = H [ (b_i - b_(i-1))\/l_i + (b_i - b_(i+1))\/l_(i+1) ] + 4 H (c_i h_(f,i)\/l_i + c_(i+1) h_(f,i+1)\/l_(i+1))$, where $d$ is the bend direction of each span ($+1$ left, $-1$ right, $0$ straight). Positive is *push-off*, negative is *pull-off*.
]

== Question 1: Read the plan (no calculation)

Fill in the tables from the drawing alone.

#tbl(columns: (auto,auto,1.2fr,1fr,1.2fr), inset: (x: 6pt, y: 9pt),
  table.header([Mast],[Chainage],[Mast on the (L / R)],[Stagger (mm)],[Wire on the (L / R)]),
  [M1],[K 33.900],[],[],[],
  [M2],[K 33.960],[],[],[],
  [M3],[K 34.015],[],[],[],
  [M4],[K 34.063],[],[],[],
  [M5],[K 34.115],[],[],[],
  [M6],[K 34.165],[],[],[],
  [M7],[K 34.219],[],[],[],
  [M8],[K 34.265],[],[],[],
)

#v(6pt)
#tbl(columns: (auto,auto,1.2fr,1fr,1.4fr), inset: (x: 6pt, y: 9pt),
  table.header([Span],[Between],[Arc length $l$ (m)],[Versine $h$ (mm)],[Curves (L / R / straight)]),
  [S1],[M1–M2],[],[],[],
  [S2],[M2–M3],[],[],[],
  [S3],[M3–M4],[],[],[],
  [S4],[M4–M5],[],[],[],
  [S5],[M5–M6],[],[],[],
  [S6],[M6–M7],[],[],[],
  [S7],[M7–M8],[],[],[],
)


== Question 2: Convert to convention A

Using Question 1, fill in the signed values. For each curved span also find the radius from the shortcut $R = l^2 \/ (8h)$.

#tbl(columns: (auto,1.4fr,1.4fr), inset: (x: 6pt, y: 9pt),
  table.header([Mast],[$s_k$ ($+1$ left, $-1$ right)],[$y_k$ (mm, $+$ = left)]),
  [M1],[],[],
  [M2],[],[],
  [M3],[],[],
  [M4],[],[],
  [M5],[],[],
  [M6],[],[],
  [M7],[],[],
  [M8],[],[],
)

#v(6pt)
#tbl(columns: (auto,1fr,1.4fr,1.2fr), inset: (x: 6pt, y: 9pt),
  table.header([Span],[$d$ ($+1$ L, $-1$ R, $0$ straight)],[$|kappa| = 8h\/l^2$ (1/m)],[$R = l^2\/8h$ (m)]),
  [S1],[],[],[],
  [S2],[],[],[],
  [S3],[],[],[],
  [S4],[],[],[],
  [S5],[],[],[],
  [S6],[],[],[],
  [S7],[],[],[],
)


== Question 3: Predict before you calculate

For each of M2 to M7 write the three offsets *away from the mast of that support* ($b_k = -s_i y_k$), also the two curve factors $c_i = s_i d$ and $c_(i+1)$ of the spans before and after the support. Then say, without computing numbers, whether the stagger and the curvature each pull the wire towards or away from its mast, and what sign you expect for $F_(R i)$.

#tbl(columns: (auto,0.8fr,0.8fr,0.9fr,0.8fr,0.9fr,1.3fr,1.1fr,1fr), inset: (x: 5pt, y: 9pt),
  table.header([Mast],[$b_(i-1)$],[$b_i$],[$b_(i+1)$ (mm)],[$c_i$],[$c_(i+1)$],[Stagger term acts (towards / away)],[Curve term acts (towards / away)],[Predicted $F_(R i)$ sign]),
  [M2],[],[],[],[],[],[],[],[],
  [M3],[],[],[],[],[],[],[],[],
  [M4],[],[],[],[],[],[],[],[],
  [M5],[],[],[],[],[],[],[],[],
  [M6],[],[],[],[],[],[],[],[],
  [M7],[],[],[],[],[],[],[],[],
)


#pagebreak()
== Question 4: Hand calculation of $F_(R i)$

Calculate the radial force at M2 to M7. Show the stagger term and the curve term separately, then the total. Say whether each support is push-off or pull-off, and whether it meets the 80 N minimum contact-wire radial load of Series 1.

#tbl(columns: (auto,1.1fr,1.1fr,1fr,1.2fr,0.9fr), inset: (x: 6pt, y: 9pt),
  table.header([Mast],[Stagger term (N)],[Curve term (N)],[$F_(R i)$ (N)],[Push-off / pull-off],[$|F| >= 80$ N?]),
  [M2],[],[],[],[],[],
  [M3],[],[],[],[],[],
  [M4],[],[],[],[],[],
  [M5],[],[],[],[],[],
  [M6],[],[],[],[],[],
  [M7],[],[],[],[],[],
)


== Question 5: Convention traps

+ *Different mast sides.* At M3 the mast is on the left, but the next mast (M4) is on the right. In the stagger term for M3, which side value $s$ do you use for the offset at M4? Calculate the stagger term at M3 both ways and say which is right and why.
+ *Kiessling's form.* Use your M4 values $b_k$ and $c_k$ from Question 3 in the *radius form* of the formula instead: convert each $h_f$ to a radius $R = l^2\/(8h_f)$, evaluate $H[(b_i - b_(i-1))\/l_i + (b_i - b_(i+1))\/l_(i+1)] + (H\/2)[c_i l_i\/R_i + c_(i+1) l_(i+1)\/R_(i+1)]$, and confirm that you get the same $F_(R 4)$.
+ *Reverse the direction.* Rewrite the data for M5 as it would be read by someone looking from the other end (towards decreasing chainage). List the three offsets $y$, the mast side, the order and lengths of the spans and the bend directions, recalculate $F_(R 5)$ and confirm it does not change.
+ *Mirror the whole plan.* Draw the whole line reflected left to right, so every "left" becomes "right". Without calculating, what happens to $F_(R i)$ at every mast, and why?
+ *Stretch.* M6 comes out below 80 N. If only the wire offset at M6 may change (the side stays), what offset (in mm) gives exactly $+80$ N, and in which direction does the wire move?

#pagebreak()

// =========================================================================== ANSWER SHEET
#block(width: 100%)[
  #text(8.5pt, weight: "bold", fill: red, tracking: 0.1em)[ANSWER SHEET · DO NOT LOOK BEFORE ATTEMPTING]\
  #v(2pt)
  #text(20pt, weight: "bold")[Answers and worked solutions]\
  #v(3pt)
  #line(length: 100%, stroke: 1.2pt + red)
]

== Answer 1

#tbl(columns: (auto, auto, 1.2fr, 1fr, 1.2fr),
  table.header([Mast],[Chainage],[Mast on the],[Stagger (mm)],[Wire on the]),
  [M1],[K 33.900],[left],[200],[right],
  [M2],[K 33.960],[left],[200],[left],
  [M3],[K 34.015],[left],[300],[right],
  [M4],[K 34.063],[right],[150],[left],
  [M5],[K 34.115],[right],[230],[right],
  [M6],[K 34.165],[right],[230],[right],
  [M7],[K 34.219],[left],[300],[left],
  [M8],[K 34.265],[left],[100],[right],
)

#v(6pt)
#tbl(columns: (auto, auto, 1.2fr, 1fr, 1.4fr),
  table.header([Span],[Between],[Arc $l$ (m)],[Versine $h$ (mm)],[Curves]),
  [S1],[M1–M2],[60],[0],[straight],
  [S2],[M2–M3],[55],[150],[left],
  [S3],[M3–M4],[48],[290],[left],
  [S4],[M4–M5],[52],[200],[left],
  [S5],[M5–M6],[50],[0],[straight],
  [S6],[M6–M7],[54],[180],[right],
  [S7],[M7–M8],[46],[270],[right],
)


== Answer 2

#tbl(columns: (auto, 1.4fr, 1.4fr),
  table.header([Mast],[$s_k$],[$y_k$ (mm)]),
  [M1],[+1],[−200],
  [M2],[+1],[+200],
  [M3],[+1],[−300],
  [M4],[−1],[+150],
  [M5],[−1],[−230],
  [M6],[−1],[−230],
  [M7],[+1],[+300],
  [M8],[+1],[−100],
)

#v(6pt)
#tbl(columns: (auto, 1fr, 1.4fr, 1.2fr),
  table.header([Span],[$d$],[$|kappa|$ (1/m)],[$R$ (m)]),
  [S1],[0 (straight)],[0],[$infinity$],
  [S2],[$+$ (left)],[3.97×10⁻⁴],[2521],
  [S3],[$+$ (left)],[10.07×10⁻⁴],[993],
  [S4],[$+$ (left)],[5.92×10⁻⁴],[1690],
  [S5],[0 (straight)],[0],[$infinity$],
  [S6],[$-$ (right)],[4.94×10⁻⁴],[2025],
  [S7],[$-$ (right)],[10.21×10⁻⁴],[980],
)


The same $y_k$ and $d$ would serve a reader going the other way (Question 5c), because they are stored against a fixed reference direction.

== Answer 3

The offsets and oriented versines use *the side of the support under study* for all three masts and both spans. Direction words refer to the net effect on the wire node at support $i$.

#tbl(columns: (auto, 0.8fr, 0.8fr, 0.9fr, 0.8fr, 0.9fr, 1.3fr, 1.1fr, 1fr),
  table.header([Mast],[$b_(i-1)$],[$b_i$],[$b_(i+1)$ (mm)],[$c_i$],[$c_(i+1)$],[Stagger term],[Curve term],[Sign of $F$]),
  [M2],[+200],[−200],[+300],[0],[+1],[away from],[towards],[$-$ pull-off],
  [M3],[−200],[+300],[−150],[+1],[+1],[towards],[towards],[$+$ push-off],
  [M4],[−300],[+150],[−230],[−1],[−1],[towards],[away from],[$-$ pull-off],
  [M5],[+150],[−230],[−230],[−1],[0],[away from],[away from],[$-$ pull-off],
  [M6],[−230],[−230],[+300],[0],[+1],[away from],[towards],[$+$ push-off],
  [M7],[+230],[−300],[+100],[−1],[−1],[away from],[away from],[$-$ pull-off],
)


== Answer 4

Terms of the formula, then totals:

#tbl(columns: (auto, 1.2fr, 1.2fr, 1.2fr, 1.2fr),
  table.header([Mast],[$H (b_i - b_(i-1))/l_i$ (N)],[$H (b_i - b_(i+1))/l_(i+1)$ (N)],[$4 H c_i h_(f,i)/l_i$ (N)],[$4 H c_(i+1) h_(f,i+1)/l_(i+1)$ (N)]),
  [M2],[−66.7],[−90.9],[0.0],[+109.1],
  [M3],[+90.9],[+93.8],[+109.1],[+241.7],
  [M4],[+93.8],[+73.1],[−241.7],[−153.8],
  [M5],[−73.1],[0.0],[−153.8],[0.0],
  [M6],[0.0],[−98.1],[0.0],[+133.3],
  [M7],[−98.1],[−87.0],[−133.3],[−234.8],
)

#v(6pt)
#tbl(columns: (auto, 1.1fr, 1.1fr, 1fr, 1.2fr, 0.9fr),
  table.header([Mast],[Stagger (N)],[Curve (N)],[$F_(R i)$ (N)],[Type],[$>= 80$ N?]),
  [M2],[−157.6],[+109.1],[*−48.5*],[pull-off],[*no*],
  [M3],[+184.7],[+350.8],[*+535.4*],[push-off],[yes],
  [M4],[+166.8],[−395.5],[*−228.7*],[pull-off],[yes],
  [M5],[−73.1],[−153.8],[*−226.9*],[pull-off],[yes],
  [M6],[−98.1],[+133.3],[*+35.2*],[push-off],[*no*],
  [M7],[−185.1],[−368.1],[*−553.2*],[pull-off],[yes],
)


#callout("Reading the table", color: blue)[
  - *M3 and M7* have stagger and curve acting the same way, so they have the largest forces. M7 is the strongest pull-off: the mast sits on the left of a right-hand curve, i.e. on the *outside*.
  - *M4* is the clearest "stagger fights the curve" case. The mast is on the right of a left curve (outside), the curve pulls the wire away, and the stagger pulls it back; the curve wins.
  - *M2* is the case where the sign of the total is opposite to the sign of the curve term: the stagger (−157.6 N) beats the curve (+109.1 N).
  - *M6* is only +35 N: the stagger term and the curve term nearly cancel, so it breaks the 80 N rule.
]

== Answer 5

*(a) Different mast sides.* The sign $s$ belongs to the support being studied, and it applies to *every* offset in that support's formula, because it only says which side is "away from the mast". For M3, $s = +1$ and $b = -s y$ gives $b_2 = -200$, $b_3 = +300$, $b_4 = -150$ mm, so
$ H [ (0.30 + 0.20)\/55 + (0.30 + 0.15)\/48 ] = 10000 (0.009091 + 0.009375) = +184.7 "N" $
If you wrongly used M4's own $s = -1$ for its offset ($b_4 = +0.15$), you would get $10000 [ 0.50\/55 + (0.30 - 0.15)\/48 ] = +122.2$ N. The mast side of M4 is irrelevant to the force on M3's mast.

*(b) Kiessling's form for M4.* $s = -1$, so $b = -s y = y = (-0.30, +0.15, -0.23)$ m (the mast is on the right, so the left-positive value $y$ equals $b$). With $l_i = 48$, $l_(i+1) = 52$:
$ H [ (0.15 + 0.30)\/48 + (0.15 + 0.23)\/52 ] = 10000 (0.009375 + 0.007308) = +166.8 "N" $
Here $s = -1$ and $d = +1$ on both spans, so $c_i = c_(i+1) = -1$ (the mast is on the outside of both bends), and the curve term is $4 H [ c_i h_(f,i)\/l_i + c_(i+1) h_(f,i+1)\/l_(i+1) ] = 40000 (-0.29\/48 - 0.20\/52) = 40000 (-0.006042 - 0.003846) = -395.5$ N. Radius form: $R_i = 48^2\/(8 dot 0.29) = 993$ m and $R_(i+1) = 52^2\/(8 dot 0.20) = 1690$ m, so $(H\/2)(c_i l_i\/R_i + c_(i+1) l_(i+1)\/R_(i+1)) = 5000 (-48\/993 - 52\/1690) = 5000 (-0.04833 - 0.03077) = -395.5$ N, the same. Total $= -228.7$ N, as in the table.

*(c) Reversed direction at M5.* Looking towards decreasing chainage, left and right swap: the mast (right) becomes left, so $s = +1$, and every offset changes sign: $y = (+230, +230, -150)$ mm for M6, M5, M4. The spans reverse: first M6–M5 (50 m, straight), then M5–M4 (52 m, 200 mm). The left bend of S4 now reads as a *right* bend, $d = -1$, and with $s = +1$ its curve factor is $c = s d = -1$. So $b = -y = (-0.23, -0.23, +0.15)$ and
$ H [ (-0.23 + 0.23)\/50 + (-0.23 - 0.15)\/52 ] = -73.1 "N", quad 4 H (0 + (-1)(0.20)\/52) = -153.8 "N" $
Total $= -226.9$ N. It matches the table value (−226.9 N). Nothing physical changed, only the labels.

*(d) Mirror the whole plan.* Every $y$, every $s$ and every $d$ changes sign, so $b = -s y$ and $c = s d$ do not change. Every $F_(R i)$ is *unchanged*. A mirrored drawing is the same structure, as it should be.

*(e) Stretch.* At M6 (mast right, $s = -1$), the curve term is $+133.3$ N and the neighbours' offsets are $b_5 = -0.23$ and $b_7 = +0.30$ m. Writing $b_6$ for the unknown offset,
$ F = 10000 [ (b_6 + 0.23)\/50 + (b_6 - 0.30)\/54 ] + 133.3 = 80 $

Solving: $b_6 = (80 - 133.3 + 9.56)/385.2 = -0.1136$ m. A negative $b$ means the wire is on the mast side, so the wire is about *114 mm* from the axis, still on the right. It is currently 230 mm, so the wire moves about *116 mm towards the track axis* (away from the mast).

#callout("What the drill is training", color: teal)[
  The same three decisions every time: *which side is the mast*, *which way does each offset lie relative to it*, and *which way does the track bend relative to it*. With those, the signs of both terms follow, and nothing in the calculation depends on the direction of travel or on how the plan was drawn.
]
