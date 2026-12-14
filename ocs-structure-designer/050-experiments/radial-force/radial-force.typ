#import "@preview/cetz:0.4.2": canvas, draw
#let d = json("radial-data.json")
#let n(x, dg: 1) = {
  let s = str(calc.round(x, digits: dg))
  s.replace("-", "−")
}
#let sg(x, dg: 0) = if x > 0.0005 { "+" + n(x, dg: dg) } else { n(x, dg: dg) }

#set page(paper: "a4", margin: (x: 18mm, y: 20mm), numbering: "1", footer: context align(right, text(8pt, fill: luma(110))[Scratch note: radial force and versine #h(1em) #counter(page).display()]))
#set text(font: "New Computer Modern", size: 10pt)
#set par(justify: true, leading: 0.62em, spacing: 1em)
#set heading(numbering: "1.")
#show heading.where(level: 1): it => block(above: 2.2em, below: 1.1em, text(size: 13pt, it))
#show heading.where(level: 2): it => block(above: 1.6em, below: 0.8em, text(size: 11pt, it))
#show figure.caption: set text(size: 8.5pt)

#align(center)[
  #text(17pt, weight: "bold")[Radial force at a contact-wire support]\
  #v(2pt)
  #text(11pt)[Four push-off / pull-off cases, one tangent case, and a versine form of Kiessling Eq. (4.12)]\
  #v(2pt)
  #text(9pt, fill: luma(100))[Scratch note, not a deliverable. Source: Kiessling, _Contact Lines for Electrical Railways_, 3rd ed., §4.1.5 (Eqs. 4.4 to 4.12, Examples 4.1 to 4.3) and Eq. 12.3.]
]

= Short answers

- *Does #emph[R] mean an average radius?* No: the formula takes $R_i$ (span before support $i$) and $R_(i+1)$ (span after it) separately. The derivation below shows that each span contributes its own term, $H l_k \/ (2 R_k)$. Eq. (4.10) has a single $R$ only because it assumes the supports $i-1, i, i+1$ all lie on one circle. If the two spans have different radii, use each span's own $R_k$ (or its own versine $h_(f,k)$). If you must reduce them to one number, the correct mean is the _span-weighted curvature_, not the arithmetic mean of $R$ (Section 7).
- *Versine form.* With $h_(f,k) = l_k^2 \/ (8 R_k)$ the curvature term becomes $4 H (h_(f,i)\/l_i + h_(f,i+1)\/l_(i+1))$. There is no $R$ in it, so a tangent track is simply $h_f = 0$ and nothing divides by zero.
- *$R -> infinity$.* Your reading is right: $H l \/ R -> 0$, and in the versine form it is exactly $h_f = 0$. The risk is only in the spreadsheet: typing $R = infinity$ is not possible, and typing $R = 0$ for "straight" would divide by zero. Take versine as the input and derive $R$ only for display.

= Conventions

#table(columns: (auto, 1fr), stroke: none, inset: (x: 4pt, y: 3pt), align: (left, left),
  [View], [Looking along *increasing chainage*. Left and right are taken in that direction. Every sketch is drawn with the left side at the top.],
  [$u$], [Lateral axis, *positive to the left*.],
  [$b_k$], [Stagger at support $k$, from the track axis to the wire, *positive to the right*. For a support on the left this is Kiessling's convention (Fig. 4.3: $-b$ is on the support side).],
  [$h_(f,k)$], [Versine of span $k$ (mid-ordinate of the chord of length $l_k$), *positive when the track curves to the left* (centre of curvature on the left), negative when it curves right. $R_k$ takes the same sign.],
  [$s_i$], [Side of support $i$: $s_i = +1$ on the left of the track, $s_i = -1$ on the right. The track and the wire are described without reference to the support, so moving a support changes only $s_i$.],
  [$F_(R i)$], [Lateral force of the wire on the support. *Positive = towards the support = push-off* (steady arm in compression). Negative = away from the support = pull-off (steady arm in tension).],
)

= Push-off and pull-off: Kiessling's definition

The support type is defined by the direction of the contact wire's lateral force on the support, which is $F_(R i)$:

- Ch. 3 (stitch wires, near Fig. 3.29): "At pull-off supports, the lateral force exerted by the contact wire is directed away from the pole. At push-off supports it is directed towards the pole."
- §4.1 (pp. 188--189, after Eq. 4.7, and again with Eqs. 4.10--4.12): the radial force is positive towards the pole at push-off supports and negative away from the pole at pull-off supports.
- Ch. 11 (cantilevers, Fig. 11.4), the same thing seen from the steady arm: at a pull-off support the wire is pulled towards the pole (arm in tension); at a push-off support it is pushed away from the pole (arm in compression).

So the support type is the *sign of $F_(R i)$*, and $F_(R i)$ is the stagger term plus the curvature term. It is a result of the geometry, not a separate input. On tangent track the stagger alone decides it. On a curve the curvature term usually dominates: supports on the inside tend to be push-off and supports on the outside pull-off, whatever the stagger (cases 3 and 4 below). With the track and the wire fixed, the only way to swap the type is to move the support to the other side of the track: only $s_i$ changes, so $F_(R i)$ keeps its size and changes sign (compare cases 2 and 5, and cases 3 and 4 below).

= The five cases

Numbers used in every sketch (Drop Tube sheet values): $H = #n(d.cases.H / 1000, dg: 0)$ kN, $l = #n(d.cases.l, dg: 0)$ m on both sides, zig-zag stagger $|b| = #n(d.cases.b, dg: 2)$ m, track versine $h_f = #n(d.cases.f, dg: 2)$ m over the span, which gives $R = l^2\/(8h_f) = #n(d.cases.R, dg: 1)$ m. The stagger term is $4 H b \/ l = #n(d.cases.stag, dg: 0)$ N and the curvature term is $H l \/ R = #n(d.cases.curv, dg: 0)$ N. The curve term is larger than the stagger term, so a curved track can change the sign of the result. In cases 2 to 5 the track curves to the left; the cases differ only in which side of the axis the wire is at support $i$ and which side of the track the supports stand.

#let panel(title, curv, bg, side, F) = {
  // curv: +1 track curves left, 0 tangent. bg: +1 wire right of the axis at support i (b_i = +b), -1 left.
  // side: +1 supports on the left (drawn at the top), -1 on the right (bottom). F = F_Ri (+ towards support i).
  let ax(x) = curv * 0.85 * calc.pow(x / 3.0, 2)
  let wu(x, k) = ax(x) - k * 0.38
  let kk = (-bg, bg, -bg)
  let xs = (-3.0, 0.0, 3.0)
  let pts = xs.zip(kk).map(((x, k)) => (x, wu(x, k)))
  let arr(x, y0, v, col) = {
    let len = v / 1000.0 * 1.15
    draw.line((x, y0), (x, y0 + len), stroke: 1.6pt + col, mark: (end: ">", fill: col, scale: 0.7))
  }
  block(breakable: false, width: 100%, height: 5.8cm, {
    text(9pt, weight: "bold", title)
    v(3pt)
    align(center, canvas(length: 0.78cm, {
      import draw: *
      let axpts = range(-30, 31).map(i => (i / 10.0, ax(i / 10.0)))
      line(..axpts, stroke: (paint: luma(130), thickness: 0.6pt, dash: "dashed"))
      for x in xs {
        circle((x, ax(x) + side * 2.2), radius: 0.22, fill: if x == 0.0 { luma(60) } else { white }, stroke: 0.7pt + luma(60))
      }
      content((0.0, ax(0.0) + side * 2.85), text(7pt)[support $i$ (#if side > 0 [left] else [right])])
      content((-3.0, ax(-3.0) + side * 2.85), text(7pt)[$i-1$])
      content((3.0, ax(3.0) + side * 2.85), text(7pt)[$i+1$])
      line(..pts, stroke: 1.3pt + rgb("#1f6fb5"))
      for p in pts { circle(p, radius: 0.07, fill: rgb("#1f6fb5"), stroke: none) }
      if F != 0 { arr(0.0, wu(0.0, bg), side * F, rgb("#c0392b")) }
      content((-0.2, wu(0.0, bg) - side * 0.55), text(7pt, fill: rgb("#1f6fb5"))[#if bg > 0 [$b_i = +b$] else [$b_i = -b$]], anchor: "east")
      line((3.95, -0.1), (5.45, -0.1), stroke: 0.4pt + luma(150))
      arr(4.2, -0.1, bg * d.cases.stag, rgb("#d68910"))
      arr(5.1, -0.1, curv * d.cases.curv, rgb("#7d3c98"))
      content((4.2, -1.55), text(6.5pt, fill: rgb("#d68910"))[stagger])
      content((5.1, -1.55), text(6.5pt, fill: rgb("#7d3c98"))[curve])
    }))
    v(1pt)
    text(8.5pt)[$F_(R i) = #sg(F) "N"$ #h(4pt) #if F > 0 [(push-off)] else if F < 0 [(pull-off)]]
  })
}

#let cs = d.cases
#let Fs(side, bg, curv) = side * (bg * cs.stag + curv * cs.curv)   // F_Ri for supports on side `side`

#figure(
  grid(columns: (1fr, 1fr), column-gutter: 8pt, row-gutter: 14pt,
    panel([Case 1: tangent, support left, $b_i = +b$], 0, 1, 1, Fs(1, 1, 0)),
    panel([Case 2: curve left, support left (inside), $b_i = +b$], 1, 1, 1, Fs(1, 1, 1)),
    panel([Case 3: curve left, support left (inside), $b_i = -b$], 1, -1, 1, Fs(1, -1, 1)),
    panel([Case 4: curve left, support right (outside), $b_i = -b$], 1, -1, -1, Fs(-1, -1, 1)),
    panel([Case 5: curve left, support right (outside), $b_i = +b$], 1, 1, -1, Fs(-1, 1, 1)),
    align(left + horizon, text(8.5pt)[
      *Reading the sketches.* Blue: contact wire. Dashed: track axis. Red arrow: resultant force of the wire on support $i$. Orange and purple arrows (right of each sketch): the two terms of Eq. (4.12), drawn in their actual direction (up = left). Cases 2 and 5 have the same track and the same wire, and so do cases 3 and 4; only the supports have moved across the track. Moving the case-1 support to the right gives $F = -#n(cs.stag, dg: 0)$ N.
    ]),
  ),
  caption: [Schematic plan views. Lateral distances are heavily exaggerated and not to scale; the arrow lengths are proportional to the forces.],
)

#table(columns: (auto, auto, auto, auto, auto), align: (left, right, right, right, left), stroke: 0.4pt + luma(170), inset: 4pt,
  [*Case*], [*Stagger term* [N]], [*Curvature term* [N]], [*$F_(R i)$* [N]], [*Support*],
  [Case 1: tangent, support left, $+b$], [#sg(Fs(1, 1, 0))], [0], [#sg(Fs(1, 1, 0))], [push-off],
  [Case 2: support left (inside), $+b$], [#sg(cs.stag)], [#sg(cs.curv)], [#sg(Fs(1, 1, 1))], [push-off (terms add)],
  [Case 3: support left (inside), $-b$], [#sg(-cs.stag)], [#sg(cs.curv)], [#sg(Fs(1, -1, 1))], [push-off (terms oppose)],
  [Case 4: support right (outside), $-b$], [#sg(cs.stag)], [#sg(-cs.curv)], [#sg(Fs(-1, -1, 1))], [pull-off (terms oppose)],
  [Case 5: support right (outside), $+b$], [#sg(-cs.stag)], [#sg(-cs.curv)], [#sg(Fs(-1, 1, 1))], [pull-off (terms add)],
)

The terms in the table are signed towards the support. Each pair of cases with the same wire (2 and 5, 3 and 4) gives the same force in space, so moving the support across the track flips the sign of $F_(R i)$ and swaps push-off and pull-off. The two terms add when the wire sits on the far side of the axis from the support and the support is inside the curve (case 2), or when both point away from the support (case 5). The worst absolute force is case 2 or case 5.

= Derivation of the versine form

*Step 1, lateral model.* Between two supports the wire is straight. Let $u_k$ be the lateral position of the wire at support $k$ (positive to the left). The slope of span $i$ is $(u_i - u_(i-1))\/l_i$. The tension $H$ acts along each wire, so for small angles the lateral force on the clamp at $i$, positive to the left, is the difference of the two slopes times $H$:
$ F_(u,i) = H [ (u_(i-1) - u_i)/l_i + (u_(i+1) - u_i)/l_(i+1) ] . $
A support on the left feels this force towards itself, a support on the right away from itself, so $F_(R i) = s_i F_(u,i)$.
This is Kiessling Eq. (4.6) with $tan alpha approx sin alpha$ (he quotes 1.5 % error at 10°).

*Step 2, split stagger from track position.* Write $u_k = a_k - b_k$, where $a_k$ is the lateral position of the track axis at support $k$ (positive to the left) and $b_k$ is the stagger (positive to the right). Then
$ F_(u,i) = underbrace(H [ (b_i - b_(i-1))/l_i + (b_i - b_(i+1))/l_(i+1) ], "stagger, Eq. (4.6)") + underbrace(H [ (a_(i-1) - a_i)/l_i + (a_(i+1) - a_i)/l_(i+1) ], "track curvature") . $

*Step 3, circular track.* Measure $x$ along the track from support $i$ and take the tangent there as the reference line. A circle of radius $R_k$ with its centre on the left ($R_k > 0$, track curving left) departs from its tangent by $a(x) = x^2\/(2 R_k)$ to the left (exact to second order). With $a_i = 0$ and $a_(i-1) = l_i^2\/(2 R_i)$, $a_(i+1) = l_(i+1)^2\/(2 R_(i+1))$:
$ "curvature term" = H [ l_i/(2 R_i) + l_(i+1)/(2 R_(i+1)) ] . $
With the stagger term of Step 2, and one radius per span ($R_i$ before support $i$, $R_(i+1)$ after it, signed positive when the track curves left), the full radial force is
#align(center, box(stroke: 0.8pt, inset: 8pt, $ F_(R i) = s_i { H [ (b_i - b_(i-1))/l_i + (b_i - b_(i+1))/l_(i+1) ] + H/2 ( l_i/R_i + l_(i+1)/R_(i+1) ) } $))
For one common $R$ the curvature term is $H (l_i + l_(i+1))\/(2R)$, which is Eq. (4.10), and $H l \/ R$ for equal spans, Eq. (4.11). Inside the braces the term is positive (to the left) when the track curves left: the taut wire is a chord of the circle, so it pulls the clamp towards the centre. A support on the left of a left-hand curve is inside the curve and the force points at it, which matches Kiessling Fig. 4.5. For a support on the left ($s_i = +1$) the boxed formula is exactly Kiessling's Eq. (4.12).

*Step 4, versine.* A chord of length $l$ on radius $R$ has mid-ordinate $h_f = l^2\/(8R)$ (the same relation as Kiessling Eq. 12.3, $R = l_"SE"^2\/(8 h_f)$). Hence $l\/(2R) = 4 h_f\/l$ and
#align(center, box(stroke: 0.8pt, inset: 8pt, $ F_(R i) = s_i { H [ (b_i - b_(i-1))/l_i + (b_i - b_(i+1))/l_(i+1) ] + 4 H ( h_(f,i) / l_i + h_(f,i+1) / l_(i+1) ) } $))
with $h_(f,k)$ signed as in the conventions table (positive when the track curves left) and $s_i$ the side of the support. For a tangent track $h_(f,k) = 0$ and only the stagger term remains. No radius appears.

*Remark.* For equal spans and a zig-zag, the stagger term is $4 H b \/ l$ (Eq. 4.7) and the curvature term is $8 H h_f \/ l$. Per side the stagger contributes $2 H b\/l$ and the curve $4 H h_f\/l$, so a zig-zag of $plus.minus b$ over a span is the same lateral kink as a track versine $h_f = b\/2$. That is a quick sanity check on whether the curve term should dominate.

= Validation

== Kiessling worked examples

Kiessling's examples have the support on the left in these terms ($s_i = +1$): his $-b$ lies on the support side, which is our left.

#let e41 = d.ex41
#let e42 = d.ex42
#let e43 = d.ex43
#table(columns: (auto, 1fr, auto, auto, auto), align: (left, left, right, right, right), stroke: 0.4pt + luma(170), inset: 4pt,
  [*Example*], [*Inputs*], [*Book* [N]], [*Eq. 4.6 / 4.12* [N]], [*Versine form* [N]],
  [4.1], [$H = 10$ kN, $b = (-0.3, 0.1, -0.3)$ m, $l = (64, 53)$ m, straight], [138], [#n(e41.F, dg: 1)], [#n(e41.F, dg: 1)],
  [4.2 (b#sub[i−1] read as −0.3)], [as 4.1 with $R = 2000$ m, so $h_f = (#n(e42.f.at(0), dg: 3), #n(e42.f.at(1), dg: 3))$ m], [430.5], [#n(e42.F_412, dg: 1) \ (Eq. 4.9 exact: #n(e42.F_49, dg: 1))], [#n(e42.F_vers, dg: 1)],
  [4.2 (as printed, b#sub[i−1] = +0.3)], [same, stagger term only #n(e42.stag_alt, dg: 1) N], [430.5], [#n(e42.F_412_alt, dg: 1) \ (Eq. 4.9 exact: #n(e42.F_49_alt_pos, dg: 1))], [#n(e42.F_412_alt, dg: 1)],
  [4.3], [$H = 10$ kN, $b = (0.3, -0.10, -3.50)$ m, $l = (56, 64)$ m, straight], [460], [#n(e43.F, dg: 1)], [#n(e43.F, dg: 1)],
)

Examples 4.1 and 4.3 reproduce the book. Example 4.2 reproduces the book value of 430.5 N only if $b_(i-1)$ is $-0.3$ m; with the printed $+0.3$ m the same formulas (both Eq. 4.12 and the exact Eq. 4.9) give #n(e42.F_412_alt, dg: 1) N. So the printed example looks like a sign typo, and Eq. 4.9, Eq. 4.12 and the versine form agree with each other to within #n(calc.abs(e42.F_49 - e42.F_412), dg: 2) N. The versine form needs no $R$: it uses $h_f = l^2 \/ (8R)$ per span and matches the $R$ form exactly because it is the same algebra.

== Radius, versine and span

#table(columns: (auto, auto, auto, auto, auto, auto), align: right, stroke: 0.4pt + luma(170), inset: 4pt,
  [*$l$ [m]*], [*$h_f$ [m]*], [*$R = l^2\/8h_f$ [m]*], [*exact $R = l^2\/8h_f + h_f\/2$*], [*$h_f$ recovered from $R$*], [*curvature term, both sides [N]*],
  ..d.vers_rows.map(r => (
    n(r.l, dg: 0), n(r.f, dg: 3),
    if r.R == none [tangent] else [#n(r.R, dg: 1)],
    if r.R_exact == none [none] else [#n(r.R_exact, dg: 1)],
    n(r.f_back, dg: 3), n(r.F_each, dg: 0))).flatten(),
)

The small-angle $R$ and the exact $R$ differ by $h_f\/2$, which is below 0.1 % for any realistic span. The first row is the Static Station sheet's equivalent radius (about 352 m from $l = 30$ m, $h_f = 0.32$ m).

== Behaviour as $R -> infinity$

#table(columns: (auto, auto, auto), align: right, stroke: 0.4pt + luma(170), inset: 4pt,
  [*$R$ [m]*], [*$h_f$ over $l = 30$ m [m]*], [*curvature term, $H = 11$ kN [N]*],
  ..d.limit.map(r => (if r.R == none [$infinity$ (tangent)] else [#n(r.R, dg: 0)], n(r.f, dg: 4), n(r.F, dg: 2))).flatten(),
)

The term falls as $1\/R$ and is exactly zero for a tangent track. In the versine form the tangent case is $h_f = 0$ and no limit has to be taken.

= Which #emph[R]? Two different radii at one support

With the derivation in Section 5 the question answers itself: each span brings its own curvature, $H l_k\/(2 R_k) = 4 H h_(f,k) \/ l_k$. Eq. (4.10) uses one $R$ because Figure 4.5 puts all three supports on one circle. Where the radius changes at support $i$ (entry to a curve, transition curve, compound curve, or curve to tangent), a single $R$ cannot describe both spans.

Example: $H = 10$ kN, $l = (#n(d.which_R.l.at(0), dg: 0), #n(d.which_R.l.at(1), dg: 0))$ m on radii $R = (#n(d.which_R.R.at(0), dg: 0), #n(d.which_R.R.at(1), dg: 0))$ m.

#table(columns: (1fr, auto), align: (left, right), stroke: 0.4pt + luma(170), inset: 4pt,
  [Per span, $H\/2 (l_i\/R_i + l_(i+1)\/R_(i+1))$], [#n(d.which_R.per_span, dg: 1) N],
  [Per span in versines, $h_f = (#n(d.which_R.f.at(0), dg: 3), #n(d.which_R.f.at(1), dg: 3))$ m, $4H(h_(f,i)\/l_i + h_(f,i+1)\/l_(i+1))$], [#n(d.which_R.F_f, dg: 1) N],
  [Single $R$ = span-weighted curvature, $1\/R_w = (l_i\/R_i + l_(i+1)\/R_(i+1))\/(l_i + l_(i+1))$, $R_w = #n(d.which_R.R_w, dg: 0)$ m], [#n(d.which_R.weighted, dg: 1) N],
  [Single $R$ = arithmetic mean of the two radii, $R = 600$ m], [#n(d.which_R.arith, dg: 1) N (#n((d.which_R.arith / d.which_R.per_span - 1) * 100, dg: 1) %)],
)

So "average" is only correct in the span-weighted-curvature sense, which is identical to the per-span sum. The arithmetic mean of $R$ is not, and it gets worse as the two radii differ more. Averaging the _versines_ is also not correct when the spans differ, because $h_f$ scales with $l^2$; each span's $h_(f,k)\/l_k$ must be formed first. The per-span versine form avoids the question: enter one versine per span.

== S-curve: the curvature reverses at the support

Signed radii ($R > 0$: the span curves left; $R < 0$: it curves right) handle a reversal without any special case. Support on the left, $H = 10$ kN, no stagger.

#table(columns: (auto, auto, auto, auto, 1fr), align: (left, right, right, right, left), stroke: 0.4pt + luma(170), inset: 4pt,
  [*$l_i, l_(i+1)$* [m]], [*$R_i, R_(i+1)$* [m]], [*Per span* [N]], [*Versines, $4H(...)$* [N]], [*One $R$ = arithmetic mean*],
  ..d.s_curve.map(r => (
    [#n(r.l.at(0), dg: 0), #n(r.l.at(1), dg: 0)],
    [#sg(r.R.at(0)), #sg(r.R.at(1))],
    [#sg(r.per_span, dg: 1)], [#sg(r.per_span_h, dg: 1)],
    [#if r.single_mean == none [$R = 0$, division by zero] else [$R = #n(r.mean_R, dg: 0)$ m: #sg(r.single_mean, dg: 0) N]],
  )).flatten(),
)

The per-span and versine forms agree. A single mean radius is meaningless here: in the symmetric case it is zero, and in the asymmetric case it is dominated by the sign change and gives a force of the wrong sign and about thirty-fold size.

= Notes and open points

- *Chord length of the layout versine.* The span versine must be taken over the span chord $l_k$. If the layout drawings quote a versine $h_(f,c)$ over a standard chord $c$ (for example 10 m or 20 m), convert with $h_(f,k) = h_(f,c) (l_k\/c)^2$, which assumes one constant radius. I have not seen your layout plans, so please confirm which chord they use.
- *Sign of $R$ in the book.* Kiessling Example 4.2 uses $R = -2000$ m and obtains a push-off contribution, and writes the term with "$plus.minus$". In the notes above the sign of $R$ (or $h_f$) only says which way the track curves, and $s_i$ says which side the support stands, which avoids the ambiguity.
- *Transition curves and spirals.* The radius changes continuously. Use the versine of each span (or the mid-span radius of each span) rather than one $R$ for the whole curve.
- *Small-angle limits.* Both Eq. (4.12) and the versine form use $sin alpha approx tan alpha$ and the parabola for the circle. For $R >= 300$ m and spans up to 65 m the exact cosine-law form (Eq. 4.9) differs by less than 0.1 N in Example 4.2.
- *Not yet checked:* effect of the cantilever geometry (steady-arm angle, actual attachment point) on how the radial force is resolved. This note stops at the force the wire exerts on the support.
