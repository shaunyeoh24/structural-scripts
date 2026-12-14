#import "@preview/cetz:0.4.2": canvas, draw
#let d = json("radial-data.json")

// ---------- palette and helpers ----------
#let navy = rgb("#12344d")
#let teal = rgb("#12807f")
#let wirec = rgb("#1f6fb5")
#let amber = rgb("#c77d0a")
#let violet = rgb("#7d3c98")
#let red = rgb("#c0392b")
#let paper = rgb("#f5f8fa")

#let n(x, dg: 1) = str(calc.round(x, digits: dg)).replace("-", "−")
#let sg(x, dg: 0) = if x > 0.0005 { "+" + n(x, dg: dg) } else { n(x, dg: dg) }

#let callout(kind, title, body) = {
  let (col, bg, tag) = if kind == "key" { (teal, rgb("#e6f4f3"), "KEY IDEA") }
    else if kind == "warn" { (amber, rgb("#fdf1dc"), "WATCH OUT") }
    else if kind == "try" { (violet, rgb("#f3e9f7"), "TRY IT") }
    else { (navy, rgb("#e8eef3"), "NOTE") }
  block(width: 100%, breakable: false, fill: bg, stroke: (left: 3pt + col), inset: (x: 12pt, y: 9pt), radius: (right: 4pt), above: 1.2em, below: 1.2em, {
    text(7.5pt, weight: "bold", fill: col, tracking: 0.8pt)[#tag #if title != none [ · #upper(title)]]
    v(3pt)
    body
  })
}

#set page(paper: "a4", margin: (x: 19mm, top: 22mm, bottom: 20mm), numbering: "1",
  footer: context [#set text(8pt, fill: luma(120)); Radial force at a contact-wire support #h(1fr) #counter(page).display()])
#set text(font: "Inter", size: 9.6pt, fill: luma(30))
#set par(justify: false, leading: 0.72em, spacing: 1.05em)
#set heading(numbering: "1")
#show heading.where(level: 1): it => block(above: 2.6em, below: 1.1em, {
  grid(columns: (auto, 1fr), column-gutter: 9pt, align: horizon,
    box(fill: navy, radius: 3pt, inset: (x: 7pt, y: 4pt), text(11pt, fill: white, weight: "bold", counter(heading).display())),
    text(15pt, weight: "bold", fill: navy, it.body))
})
#show heading.where(level: 2): it => block(above: 1.8em, below: 0.8em, text(11pt, weight: "bold", fill: teal, it.body))
#show figure.caption: set text(8.3pt, fill: luma(80))
#show figure: set block(above: 1.4em, below: 1.4em)
#show math.equation.where(block: true): set block(above: 1.2em, below: 1.2em)

// ---------- title banner ----------
#block(width: 100%, fill: navy, radius: 6pt, inset: (x: 20pt, y: 18pt), {
  text(8pt, fill: rgb("#9fd3d1"), weight: "bold", tracking: 1.5pt)[OVERHEAD CONTACT LINE · STUDY NOTE]
  v(4pt)
  text(21pt, fill: white, weight: "bold")[Why does a wire push on its support?]
  v(2pt)
  text(11.5pt, fill: rgb("#d6e6ef"))[Radial force from stagger and track curvature, and a version of the formula that uses the track versine]
})

#v(10pt)
#grid(columns: (1fr, 1fr, 1fr), column-gutter: 8pt,
  block(fill: paper, radius: 4pt, inset: 10pt, width: 100%)[#text(8pt, weight: "bold", fill: teal)[YOU WILL LEARN] \ #v(2pt) Where the sideways force on a support comes from, and how to calculate it.],
  block(fill: paper, radius: 4pt, inset: 10pt, width: 100%)[#text(8pt, weight: "bold", fill: teal)[YOU NEED] \ #v(2pt) Right-angled triangles, sine, and Pythagoras. Nothing else.],
  block(fill: paper, radius: 4pt, inset: 10pt, width: 100%)[#text(8pt, weight: "bold", fill: teal)[SOURCE] \ #v(2pt) Kiessling, _Contact Lines for Electrical Railways_, §4.1.5 (Eq. 4.4 to 4.12) and Eq. 12.3.],
)

= A taut wire pushes sideways on a kink

Pluck a guitar string and it vibrates. Pull a washing line sideways with your finger and you can feel it pulling back. The reason is the same in both cases: *a taut wire that changes direction presses sideways on whatever makes it change direction*. A perfectly straight wire presses sideways on nothing.

The contact wire of an electrified railway is held at a tension $H$ (about 10 to 15 kN). At each support the wire is clamped to a steady arm. If the wire arrives from one direction and leaves in another, the clamp, the steady arm and the cantilever have to carry the sideways part of $H$. That force is the *radial force* $F_(R i)$ at support $i$.

#figure(
  canvas(length: 0.72cm, {
    import draw: *
    let P1 = (0, 0)
    let u1 = (-4.0, 0.95)
    let u2 = (4.0, 1.25)
    let nrm(v) = calc.sqrt(v.at(0) * v.at(0) + v.at(1) * v.at(1))
    let e1 = (u1.at(0) / nrm(u1) * 3.3, u1.at(1) / nrm(u1) * 3.3)
    let e2 = (u2.at(0) / nrm(u2) * 3.3, u2.at(1) / nrm(u2) * 3.3)
    // reference line (straight through the clamp)
    line((-6.5, 0), (6.5, 0), stroke: (paint: luma(150), thickness: 0.6pt, dash: "dashed"))
    content((6.6, -0.35), text(7pt, fill: luma(110))[reference line], anchor: "east")
    // wire
    line((-6.2, 6.2 * 0.95 / 4.0), P1, (6.2, 6.2 * 1.25 / 4.0), stroke: 1.5pt + wirec)
    // support above
    circle((0, 4.6), radius: 0.35, fill: luma(60), stroke: none)
    content((0, 5.4), text(8pt)[support $i$ (above)])
    line((0, 4.25), (0, 0.15), stroke: (paint: luma(150), thickness: 0.5pt, dash: "dotted"))
    // H arrows
    line(P1, e1, stroke: 1.6pt + wirec, mark: (end: ">", fill: wirec, scale: 0.8))
    line(P1, e2, stroke: 1.6pt + wirec, mark: (end: ">", fill: wirec, scale: 0.8))
    content((e1.at(0) - 0.3, e1.at(1) + 0.55), text(8.5pt, fill: wirec)[$H$ to the left])
    content((e2.at(0) + 0.1, e2.at(1) + 0.6), text(8.5pt, fill: wirec)[$H$ to the right])
    // vertical components
    line((e1.at(0), 0), e1, stroke: (paint: wirec, thickness: 0.6pt, dash: "dashed"))
    line((e2.at(0), 0), e2, stroke: (paint: wirec, thickness: 0.6pt, dash: "dashed"))
    line((e1.at(0), 0), (e1.at(0), e1.at(1)), stroke: 1.4pt + amber, mark: (end: ">", fill: amber, scale: 0.7))
    line((e2.at(0), 0), (e2.at(0), e2.at(1)), stroke: 1.4pt + amber, mark: (end: ">", fill: amber, scale: 0.7))
    content((e1.at(0) - 0.1, e1.at(1) / 2), text(8pt, fill: amber)[$H sin alpha_1$], anchor: "east")
    content((e2.at(0) + 0.1, e2.at(1) / 2), text(8pt, fill: amber)[$H sin alpha_2$], anchor: "west")
    // angles
    let a1 = calc.atan2(4.0, 0.95)
    let a2 = calc.atan2(4.0, 1.25)
    arc((1.6 * calc.cos(180deg - a1), 1.6 * calc.sin(180deg - a1)), start: 180deg - a1, stop: 180deg, radius: 1.6, stroke: 0.6pt)
    arc((1.9 * calc.cos(0deg), 1.9 * calc.sin(0deg)), start: 0deg, stop: a2, radius: 1.9, stroke: 0.6pt)
    content((-2.2, 0.38), text(8pt)[$alpha_1$])
    content((2.3, 0.38), text(8pt)[$alpha_2$])
    // resultant
    line((0, 0), (0, e1.at(1) + e2.at(1)), stroke: 2.4pt + red, mark: (end: ">", fill: red, scale: 0.9))
    content((0.35, (e1.at(1) + e2.at(1)) / 2 + 0.15), text(9pt, fill: red, weight: "bold")[$F_(R i)$], anchor: "west")
  }),
  caption: [Plan view looking down on the track. The wire sags away from the support at the clamp, so both pieces leave the clamp slightly towards the support. Each piece pulls with $H$ along itself; the sideways parts (amber) add up to the radial force (red).],
)

#callout("key", "Force from a kink")[
  Each piece of wire gives a sideways force of $H sin alpha$, where $alpha$ is the small angle between that piece and the straight reference line. For small angles $sin alpha approx tan alpha =$ *slope* (sideways shift divided by length along the track). So
  $ F_(R i) = H times ("slope of the left piece" + "slope of the right piece") , $
  where both slopes are counted towards the same side. No kink, no force.
]

= Sign conventions

Before any numbers, we need to agree on what "positive" means. Stand on the track and look along *increasing chainage* (the direction in which the kilometre numbers grow). Left and right are taken in that direction, and every sketch in this note is drawn with the *left side at the top*. The track and the wire are described with left and right only, so they stay where they are whichever side the support stands on.

#figure(
  canvas(length: 0.72cm, {
    import draw: *
    line((-6, 0), (6, 0), stroke: (paint: luma(120), thickness: 0.7pt, dash: "dashed"))
    content((6.1, -0.4), text(7.5pt, fill: luma(100))[track axis], anchor: "east")
    circle((0, 4.8), radius: 0.4, fill: luma(60), stroke: none)
    content((0, 5.7), text(8.5pt)[*support on the left* ($s_i = +1$)])
    content((-6.0, 2.6), text(7.5pt, fill: luma(100))[left], anchor: "west")
    content((-6.0, -2.6), text(7.5pt, fill: luma(100))[right], anchor: "west")
    // stagger arrows: + right (down), - left (up)
    line((-4.5, 0), (-4.5, -1.7), stroke: 1.4pt + amber, mark: (end: ">", fill: amber, scale: 0.7))
    content((-4.8, -0.85), text(8pt, fill: amber)[$+b$ (right)], anchor: "east")
    line((-4.5, 0), (-4.5, 1.7), stroke: 1.4pt + luma(130), mark: (end: ">", fill: luma(130), scale: 0.7))
    content((-4.8, 0.85), text(8pt, fill: luma(100))[$-b$ (left)], anchor: "east")
    // force
    line((3.2, 0), (3.2, 2.6), stroke: 2pt + red, mark: (end: ">", fill: red, scale: 0.8))
    content((3.5, 1.3), text(8pt, fill: red)[$F_(R i) > 0$: *push-off* \ (towards the support, \ arm in compression)], anchor: "west")
    line((3.2, 0), (3.2, -2.6), stroke: 2pt + violet, mark: (end: ">", fill: violet, scale: 0.8))
    content((3.5, -1.5), text(8pt, fill: violet)[$F_(R i) < 0$: *pull-off* \ (away from the support, \ arm in tension)], anchor: "west")
  }),
  caption: [Sign conventions, looking along increasing chainage with the left at the top. Stagger $b$ is positive to the right of the track axis. The force is signed by the support: positive towards it.],
)

#table(columns: (auto, 1fr), stroke: none, inset: (x: 6pt, y: 4pt), align: left,
  [*$s_i$*], [Side of support $i$: $+1$ when it stands on the left of the track, $-1$ on the right.],
  [*$b_k$*], [Stagger at support $k$: the sideways distance from the track axis to the wire. Positive to the right. (For a support on the left that is "away from the support", Kiessling's convention.)],
  [*$l_k$*], [Length of span $k$, in metres, between support $k-1$ and support $k$.],
  [*$R_k$*], [Radius of the track curve in span $k$ (span $k$ runs from support $k-1$ to support $k$). So $R_i$ is the radius of the span *before* support $i$ and $R_(i+1)$ the radius of the span *after* it. Large $R$ means a gentle curve. Signed like the versine: positive when the track curves to the left, negative when it curves to the right.],
  [*$h_f$*], [Versine (section 4): how far the track bulges away from the straight chord across one span. Positive when the track curves to the *left* (centre of the curve on the left).],
)

#callout("key", "Push-off or pull-off is a result, not a choice")[
  Kiessling defines the support type by the direction of the wire's sideways force on the support:
  - Ch. 3: "At pull-off supports, the lateral force exerted by the contact wire is directed away from the pole. At push-off supports it is directed towards the pole."
  - §4.1 (pp. 188--189): the radial force is positive (towards the pole) at push-off supports and negative (away) at pull-off supports.
  - Ch. 11 (Fig. 11.4) says the same from the steady arm's side: a pull-off arm holds the wire back (tension), a push-off arm pushes it out (compression).

  So the type is just the *sign of $F_(R i)$*, and $F_(R i)$ has a stagger part and a curve part. On straight track the stagger decides it. On a curve the curve part usually wins: a support on the inside of a curve is push-off and one on the outside is pull-off, more or less whatever the stagger (section 6, cases 3 and 4). Keep the track and the wire where they are and move the support to the other side of the track: only $s_i$ changes, the same force now points away from the support instead of towards it, and push-off becomes pull-off.
]

= Source 1: stagger

On straight track the contact wire is deliberately zig-zagged ("staggered") from side to side so that it wears the pantograph strip evenly. At a support with stagger $b_i$, with neighbours at $b_(i-1)$ and $b_(i+1)$, the wire is shifted sideways by $b_i - b_(i-1)$ over span $l_i$, and by $b_i - b_(i+1)$ over span $l_(i+1)$. Using the slope idea from section 1, for a support on the left (a support on the right gets the opposite sign, section 5):

$ F_("stagger") = H [ (b_i - b_(i-1))/l_i + (b_i - b_(i+1))/l_(i+1) ] $

If the stagger alternates $+b, -b, +b$ and the spans are equal, this becomes $4 H b \/ l$ (Kiessling Eq. 4.7).

#callout("try", "Check against the textbook")[
  Kiessling Example 4.1 (his support is on the left in our terms): $H = 10$ kN, $b = (-0.3, +0.1, -0.3)$ m, spans $64$ m and $53$ m. \
  $F = 10000 times [ (0.1 + 0.3)/64 + (0.1 + 0.3)/53 ] = 10000 times (#n(0.4 / 64, dg: 5) + #n(0.4 / 53, dg: 5)) = #n(d.ex41.F, dg: 1)$ N.
  The book gives 138 N. The result is positive, so the steady arm is pushed towards the support: a push-off case.
]

= Source 2: track curvature

On a curved track the contact wire follows the track, but between two supports it is a *straight chord* across the curve. So even with zero stagger, the wire changes direction at every support and presses on it.

== The geometry of a chord

Take one span of length $l$ along a circle of radius $R$. Join the two supports with a chord. The largest gap between chord and circle, measured at the middle of the span, is the *versine* $h_f$ (also called the mid-ordinate or sagitta).

#figure(
  canvas(length: 0.8cm, {
    import draw: *
    let Rr = 5.0
    let hl = 3.4
    let yA = Rr - calc.sqrt(Rr * Rr - hl * hl)
    let arcpts = range(-40, 41).map(i => (i / 10.0 * 0.85, Rr - calc.sqrt(Rr * Rr - calc.pow(i / 10.0 * 0.85, 2))))
    line(..arcpts, stroke: 1.6pt + luma(70))
    content((0, -0.7), text(8pt)[track axis (arc)])
    line((-hl, yA), (hl, yA), stroke: 1.4pt + wirec)
    content((hl + 0.3, yA), text(8pt, fill: wirec)[wire (chord)], anchor: "west")
    circle((0, Rr), radius: 0.09, fill: black)
    content((0.35, Rr + 0.3), text(8pt)[centre $C$], anchor: "west")
    line((0, Rr), (-hl, yA), stroke: (paint: luma(110), thickness: 0.7pt, dash: "dashed"))
    line((0, Rr), (hl, yA), stroke: (paint: luma(110), thickness: 0.7pt, dash: "dashed"))
    line((0, Rr), (0, 0), stroke: (paint: luma(110), thickness: 0.7pt, dash: "dashed"))
    content((-hl / 2 - 0.15, (Rr + yA) / 2 + 0.25), text(8.5pt)[$R$], anchor: "east")
    content((0.2, (Rr + yA) / 2 + 0.6), text(8.5pt)[$R - h_f$], anchor: "west")
    line((0, 0), (0, yA), stroke: 2.4pt + red)
    content((0.3, yA / 2), text(9pt, fill: red, weight: "bold")[$h_f$], anchor: "west")
    line((0, yA + 0.5), (-hl, yA + 0.5), stroke: 0.6pt, mark: (start: ">", end: ">", scale: 0.45))
    line((0, yA + 0.5), (hl, yA + 0.5), stroke: 0.6pt, mark: (start: ">", end: ">", scale: 0.45))
    content((-hl / 2, yA + 0.95), text(8pt)[$l\/2$])
    content((hl / 2, yA + 0.95), text(8pt)[$l\/2$])
    circle((-hl, yA), radius: 0.18, fill: white, stroke: 1pt + luma(60))
    circle((hl, yA), radius: 0.18, fill: white, stroke: 1pt + luma(60))
    content((-hl, yA - 0.7), text(7.5pt)[support $i-1$])
    content((hl, yA - 0.7), text(7.5pt)[support $i$])
    let th = calc.asin(hl / Rr)
    arc((1.6 * calc.cos(270deg - th), Rr + 1.6 * calc.sin(270deg - th)), start: 270deg - th, stop: 270deg, radius: 1.6, stroke: 0.6pt)
    content((-0.6, Rr - 2.3), text(8.5pt)[$theta$])
  }),
  caption: [One span on a curve (not to scale; real versines are a few centimetres to decimetres). The chord is the wire, the arc is the track. The right-angled triangle $C$, midpoint of chord, support has sides $R - h_f$, $l\/2$ and hypotenuse $R$.],
)

*How are $h_f$, $l$ and $R$ related?* Pythagoras in the right-angled triangle of the figure:
$ R^2 = (l/2)^2 + (R - h_f)^2 quad => quad l^2/4 = 2 R h_f - (h_f)^2 . $
The versine is tiny compared with $R$ (centimetres against hundreds of metres), so $(h_f)^2$ can be dropped:
$ h_f approx l^2/(8 R) quad quad "or equivalently" quad quad R approx l^2/(8 h_f) . $
This is also Kiessling Eq. 12.3. Keep this relation: it is how you convert between a track radius and a versine on a drawing.

== The sideways force from the curve

In the same triangle the angle $theta$ at the centre satisfies $sin theta = (l\/2)\/R$. The angle between the chord (the wire) and the track tangent at a support is the same $theta$. So each piece of wire presses sideways with

$ H sin theta = H dot l/(2 R) . $

A support has a span on each side, so the curvature part of the radial force is

$ F_("curve") = H/2 ( l_i/R_i + l_(i+1)/R_(i+1) ) . $

If both spans lie on the same circle ($R_i = R_(i+1) = R$) this is Kiessling Eq. 4.10, $H (l_i + l_(i+1))\/(2R)$, and $H l\/R$ for equal spans (Eq. 4.11). Now replace each $1\/(2R_k)$ by $4 h_(f,k)\/l_k^2$ and you get a version with no radius at all:

$ F_("curve") = 4 H ( h_(f,i)/l_i + h_(f,i+1)/l_(i+1) ) . $

#callout("key", "Which way does the curve push?")[
  A taut wire that is a chord of a circle pulls its clamp *towards the centre of the circle*. On a left-hand curve ($R > 0$, $h_f > 0$) the force points left. A support on the left is then on the inside of the curve: the force points at it, push-off, positive. A support on the right is on the outside: the force points away from it, pull-off, negative. That is why Kiessling writes "$plus.minus$" in Eq. 4.12; here the curve direction is in the sign of $R$ and the support's side is in $s_i$.
]

= Putting the two together

Stagger and curvature just add (both are sideways forces from kinks). The bracket is the force pointing left; $s_i$ turns it into the force towards the support. Written with one radius for each span, and then with versines, the radial force is:

#grid(columns: (1fr, 1fr), column-gutter: 10pt,
  block(fill: paper, radius: 4pt, inset: 10pt, width: 100%)[
    #text(8pt, weight: "bold", fill: navy)[WITH THE RADII ($R_i$ BEFORE, $R_(i+1)$ AFTER)]
    $ F_(R i) = s_i { H [ (b_i - b_(i-1))/l_i + (b_i - b_(i+1))/l_(i+1) ] + H/2 ( l_i/R_i + l_(i+1)/R_(i+1) ) } $
  ],
  block(fill: rgb("#e6f4f3"), radius: 4pt, inset: 10pt, width: 100%, stroke: 0.8pt + teal)[
    #text(8pt, weight: "bold", fill: teal)[WITH THE VERSINE (NO R)]
    $ F_(R i) = s_i { H [ (b_i - b_(i-1))/l_i + (b_i - b_(i+1))/l_(i+1) ] + 4 H ( h_(f,i)/l_i + h_(f,i+1)/l_(i+1) ) } $
  ],
)

Kiessling's Eq. 4.12 is the special case $R_i = R_(i+1) = R$. There the second term becomes $plus.minus H (l_i + l_(i+1))\/(2R)$: the book carries the sign in a "$plus.minus$" and uses one $R$. Here the curve direction sits inside each $R_k$ (and each $h_(f,k)$): $h_f > 0$ when the track curves left, $h_f < 0$ when it curves right, $h_f = 0$ on tangent track. The side of the support is $s_i$. With the support on the left ($s_i = +1$) the formula is exactly Kiessling's.

#callout("key", "Why prefer the versine form?")[
  - *Tangent track needs no special case.* $h_f = 0$ gives zero curvature force. With $R$ you would have to type "infinity", or guard against dividing by zero.
  - *It matches the layout drawings*, which quote versines, not radii.
  - *Each span carries its own $h_f$*, so spans on different curves are handled correctly (section 8).
]

= Five cases, one numerical example

Take the Drop Tube numbers: $H = #n(d.cases.H / 1000, dg: 0)$ kN, span $l = #n(d.cases.l, dg: 0)$ m on both sides, stagger $|b| = #n(d.cases.b, dg: 2)$ m, and (on curves) a versine $h_f = #n(d.cases.f, dg: 2)$ m over the span, which means $R = l^2\/(8 h_f) = #n(d.cases.R, dg: 1)$ m.

- Stagger term for a $+b$ support in a zig-zag: $4 H b\/l = #n(d.cases.stag, dg: 0)$ N.
- Curvature term: $8 H h_f\/l = H l\/R = #n(d.cases.curv, dg: 0)$ N.

The curvature term is more than three times the stagger term, so on this curve the curve decides the direction of the force. In all the curved cases the track curves to the left. Two choices give four cases: which side of the track the supports stand (left = inside the curve, right = outside), and which side of the axis the wire is at support $i$ ($b_i = +b$ right, or $-b$ left). Add the tangent case and there are five.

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
    draw.line((x, y0), (x, y0 + len), stroke: 1.8pt + col, mark: (end: ">", fill: col, scale: 0.7))
  }
  block(breakable: false, width: 100%, height: 6.9cm, fill: paper, radius: 5pt, inset: 9pt, {
    text(8.6pt, weight: "bold", fill: navy, title)
    v(3pt)
    align(center, canvas(length: 0.72cm, {
      import draw: *
      let axpts = range(-30, 31).map(i => (i / 10.0, ax(i / 10.0)))
      line(..axpts, stroke: (paint: luma(130), thickness: 0.6pt, dash: "dashed"))
      for x in xs {
        circle((x, ax(x) + side * 2.2), radius: 0.22, fill: if x == 0.0 { luma(60) } else { white }, stroke: 0.7pt + luma(60))
      }
      content((0.0, ax(0.0) + side * 2.85), text(7pt)[support $i$ (#if side > 0 [left] else [right])])
      content((-3.0, ax(-3.0) + side * 2.85), text(7pt)[$i-1$])
      content((3.0, ax(3.0) + side * 2.85), text(7pt)[$i+1$])
      line(..pts, stroke: 1.3pt + wirec)
      for p in pts { circle(p, radius: 0.07, fill: wirec, stroke: none) }
      if F != 0 { arr(0.0, wu(0.0, bg), side * F, red) }
      content((-0.2, wu(0.0, bg) - side * 0.55), text(7pt, fill: wirec)[#if bg > 0 [$b_i = +b$] else [$b_i = -b$]], anchor: "east")
      line((3.7, -0.1), (5.800000000000001, -0.1), stroke: 0.4pt + luma(150))
      arr(4.1, -0.1, bg * d.cases.stag, amber)
      arr(5.4, -0.1, curv * d.cases.curv, violet)
      content((4.1, -1.65), text(6.5pt, fill: amber)[stagger])
      content((5.4, -1.65), text(6.5pt, fill: violet)[curve])
    }))
    v(1pt)
    text(9pt, weight: "bold", fill: if F > 0 { teal } else if F < 0 { violet } else { luma(60) })[$F_(R i) = #sg(F) "N"$] + text(8.5pt)[ #if F > 0 [push-off] else if F < 0 [pull-off]]
  })
}

#let cs = d.cases
#let Fs(side, bg, curv) = side * (bg * cs.stag + curv * cs.curv)   // F_Ri for supports on side `side`

#figure(
  grid(columns: (1fr, 1fr), column-gutter: 9pt, row-gutter: 9pt,
    panel([Case 1 · tangent, support left, $b_i = +b$], 0, 1, 1, Fs(1, 1, 0)),
    panel([Case 2 · support left (inside), $b_i = +b$], 1, 1, 1, Fs(1, 1, 1)),
    panel([Case 3 · support left (inside), $b_i = -b$], 1, -1, 1, Fs(1, -1, 1)),
    panel([Case 4 · support right (outside), $b_i = -b$], 1, -1, -1, Fs(-1, -1, 1)),
    panel([Case 5 · support right (outside), $b_i = +b$], 1, 1, -1, Fs(-1, 1, 1)),
    block(width: 100%, inset: 8pt, text(8.3pt)[
      *How to read a panel.* Blue is the contact wire and the dashed line is the track axis. The red arrow is the force of the wire on support $i$. The small orange and purple arrows on the right are the two terms, drawn in the direction they actually act (up = left). Look at cases 2 and 5: the same track, the same wire, the same force in space. Only the supports have moved across the track, so the force that pointed at them now points away. Cases 3 and 4 are the same pair.
    ]),
  ),
  caption: [Plan views, schematic: the sideways distances are exaggerated far beyond scale. Arrow lengths are proportional to the forces.],
)

#table(columns: (auto, auto, auto, auto, 1fr), align: (left, right, right, right, left), stroke: (x: none, y: 0.4pt + luma(190)), inset: 5pt,
  table.header([*Case*], [*Stagger* [N]], [*Curve* [N]], [*Total* [N]], [*Support type*]),
  [1 · tangent, left, $+b$], [#sg(Fs(1, 1, 0))], [0], [*#sg(Fs(1, 1, 0))*], [push-off],
  [2 · left (inside), $+b$], [#sg(cs.stag)], [#sg(cs.curv)], [*#sg(Fs(1, 1, 1))*], [push-off, both terms add],
  [3 · left (inside), $-b$], [#sg(-cs.stag)], [#sg(cs.curv)], [*#sg(Fs(1, -1, 1))*], [push-off, terms oppose],
  [4 · right (outside), $-b$], [#sg(cs.stag)], [#sg(-cs.curv)], [*#sg(Fs(-1, -1, 1))*], [pull-off, terms oppose],
  [5 · right (outside), $+b$], [#sg(-cs.stag)], [#sg(-cs.curv)], [*#sg(Fs(-1, 1, 1))*], [pull-off, both terms add],
)

#callout("warn", "Alternate supports, alternate answers")[
  Because stagger alternates $+b, -b$ along a curve, neighbouring supports are in different cases: with the support inside a curve you will find a case-2 support (large push-off) next to a case-3 support (smaller push-off). Design each support for its own case, and check the largest.
]

= What happens as the radius gets large?

A gentler curve means a larger $R$. The versine over a 30 m span shrinks as $1\/R$, and so does the curvature force:

#table(columns: (1fr, 1fr, 1fr), align: right, stroke: (x: none, y: 0.4pt + luma(190)), inset: 5pt,
  table.header([*Radius $R$* [m]], [*Versine $h_f$ over 30 m* [m]], [*Curve force, $H = 11$ kN* [N]]),
  ..d.limit.map(r => (if r.R == none [$infinity$ (tangent)] else [#n(r.R, dg: 0)], n(r.f, dg: 4), n(r.F, dg: 2))).flatten(),
)

As $R -> infinity$ the curve force goes to zero smoothly, and the track becomes tangent, which is case 1. This is why the formula is physically sensible. It is also why the versine form is easier to code: a tangent track is simply $h_f = 0$, whereas $R = infinity$ cannot be typed into a cell.

= One radius, or two?

Equation 4.10 has a single $R$. Does that mean the average of the left and right radii? *No.* Section 4 showed that each span contributes its own $H l_k \/ (2 R_k)$. Kiessling uses one $R$ because his Figure 4.5 puts all three supports on the same circle. If the radius changes at support $i$ (entering a curve, a transition curve, or a curve that changes radius), use each span's own $R_k$ or $h_(f,k)$:

$ F_("curve") = H/2 ( l_i/R_i + l_(i+1)/R_(i+1) ) = 4 H ( h_(f,i)/l_i + h_(f,i+1)/l_(i+1) ) . $

#callout("try", "Why not just average the radii?")[
  Spans $l = (#n(d.which_R.l.at(0), dg: 0), #n(d.which_R.l.at(1), dg: 0))$ m on radii $R = (#n(d.which_R.R.at(0), dg: 0), #n(d.which_R.R.at(1), dg: 0))$ m, $H = 10$ kN.

  #table(columns: (1fr, auto), stroke: none, inset: (x: 4pt, y: 3pt), align: (left, right),
    [Per span, $H/2 (l_i\/R_i + l_(i+1)\/R_(i+1))$], [*#n(d.which_R.per_span, dg: 1) N*],
    [Per span with versines $h_f = (#n(d.which_R.f.at(0), dg: 3), #n(d.which_R.f.at(1), dg: 3))$ m], [*#n(d.which_R.F_f, dg: 1) N*],
    [One $R$ = arithmetic mean of 400 and 800, so 600 m], [#n(d.which_R.arith, dg: 1) N (#n((d.which_R.arith / d.which_R.per_span - 1) * 100, dg: 1) %)],
    [One $R_w$ from the span-weighted curvature, $R_w = #n(d.which_R.R_w, dg: 0)$ m], [#n(d.which_R.weighted, dg: 1) N],
  )

  The arithmetic mean of $R$ is wrong, and the error grows as the radii differ more. The correct single "average" is the span-weighted _curvature_ $1\/R_w = (l_i\/R_i + l_(i+1)\/R_(i+1))\/(l_i + l_(i+1))$, which is just the per-span sum in disguise. Averaging the _versines_ is also wrong when spans differ, because $h_f$ scales with $l^2$.
]

#callout("try", "An S-curve")[
  What if the track curves one way before support $i$ and the other way after it? With signed radii nothing changes. Take $H = 10$ kN, no stagger, the support on the left, and the track curving left before the support ($R_i > 0$) and right after it ($R_(i+1) < 0$):

  #table(columns: (auto, auto, auto, 1fr), stroke: (x: none, y: 0.4pt + luma(190)), inset: 4pt, align: (left, right, right, right),
    table.header([*Spans $l_i, l_(i+1)$* [m]], [*$R_i, R_(i+1)$* [m]], [*Per span, $H/2 (l_i\/R_i + l_(i+1)\/R_(i+1))$*], [*One $R$ = mean of the two*]),
    ..d.s_curve.map(r => (
      [#n(r.l.at(0), dg: 0), #n(r.l.at(1), dg: 0)],
      [#sg(r.R.at(0)), #sg(r.R.at(1))],
      [*#sg(r.per_span, dg: 1) N*],
      [#if r.single_mean == none [$R = 0$: division by zero] else [$R = #n(r.mean_R, dg: 0)$ m gives #sg(r.single_mean, dg: 0) N]],
    )).flatten(),
  )

  In the first row the two spans push equal and opposite, so the curve adds nothing at support $i$, while an "average radius" of $(600 - 600)\/2 = 0$ would divide by zero. In the second row the per-span terms are $+#n(10000.0 / 2 * 40 / 500, dg: 1)$ N and $-#n(10000.0 / 2 * 50 / 800, dg: 1)$ N, which nearly cancel to #sg(d.s_curve.at(1).per_span, dg: 1) N; the single mean radius of #n(d.s_curve.at(1).mean_R, dg: 0) m gives #sg(d.s_curve.at(1).single_mean, dg: 0) N, over thirty times too large and in the wrong direction. The versines, $h_f = (#n(d.s_curve.at(1).h.at(0), dg: 3), #n(d.s_curve.at(1).h.at(1), dg: 3))$ m, give the same #sg(d.s_curve.at(1).per_span_h, dg: 1) N.
]

= Does it agree with the textbook?

Kiessling gives three worked examples. All three were recalculated with the formulas above (the versine form uses $h_f = l^2\/(8R)$ for each span).

#table(columns: (auto, 1fr, auto, auto, auto), align: (left, left, right, right, right), stroke: (x: none, y: 0.4pt + luma(190)), inset: 5pt,
  table.header([*Example*], [*Inputs*], [*Book* [N]], [*Eq. 4.12* [N]], [*Versine* [N]]),
  [4.1], [$H = 10$ kN, $b = (-0.3, 0.1, -0.3)$, $l = (64, 53)$ m, straight], [138], [#n(d.ex41.F, dg: 1)], [#n(d.ex41.F, dg: 1)],
  [4.2, with $b_(i-1) = -0.3$], [As 4.1, curved with $R = 2000$ m, so $h_f = (#n(d.ex42.f.at(0), dg: 3), #n(d.ex42.f.at(1), dg: 3))$ m], [430.5], [#n(d.ex42.F_412, dg: 1)], [#n(d.ex42.F_vers, dg: 1)],
  [4.2, as printed ($b_(i-1) = +0.3$)], [Same, stagger term #n(d.ex42.stag_alt, dg: 1) N], [430.5], [#n(d.ex42.F_412_alt, dg: 1)], [#n(d.ex42.F_412_alt, dg: 1)],
  [4.3], [$H = 10$ kN, $b = (0.3, -0.10, -3.50)$, $l = (56, 64)$ m, straight], [460], [#n(d.ex43.F, dg: 1)], [#n(d.ex43.F, dg: 1)],
)

#callout("note", "A likely typo in the book")[
  Examples 4.1 and 4.3 match the book. Example 4.2 matches only if $b_(i-1)$ is $-0.3$ m. With the printed $+0.3$ m, both Eq. 4.12 and the exact cosine-law Eq. 4.9 give #n(d.ex42.F_412_alt, dg: 1) N rather than 430.5 N. The exact and approximate forms agree with each other to #n(calc.abs(d.ex42.F_49 - d.ex42.F_412), dg: 2) N, so the formulas are fine; the printed input is the likely culprit. This is my inference from the numbers, not something the book states.
]

The relation between versine, span and radius was also checked numerically:

#table(columns: (auto, auto, auto, auto, 1fr), align: right, stroke: (x: none, y: 0.4pt + luma(190)), inset: 5pt,
  table.header([*$l$* [m]], [*$h_f$* [m]], [*$R = l^2\/8h_f$* [m]], [*Exact $R$* [m]], [*Curve force both sides, $H = 11$ kN* [N]]),
  ..d.vers_rows.map(r => (
    n(r.l, dg: 0), n(r.f, dg: 3),
    if r.R == none [tangent] else [#n(r.R, dg: 1)],
    if r.R_exact == none [none] else [#n(r.R_exact, dg: 1)],
    n(r.F_each, dg: 0))).flatten(),
)

The "exact" radius is $l^2\/(8h_f) + h_f\/2$ (from keeping the $(h_f)^2$ term in section 4). The difference is half the versine, far below the accuracy of any survey.

= Using this in a spreadsheet

+ *Inputs per span:* length $l_k$ and versine $h_(f,k)$ (signed: positive when the track curves left, looking along increasing chainage). Per support: stagger $b_i$ and its two neighbours (positive right), and the side $s_i$ the support stands on.
+ *Check the chord.* The versine must be measured over the span itself. If your layout plan quotes a versine $h_(f,c)$ over a standard chord $c$ (for example 10 m or 20 m), convert with $h_(f,k) = h_(f,c) (l_k\/c)^2$. This assumes one constant radius. _I have not yet seen which chord your layouts use._
+ *Compute* $F_(R i)$ with the versine formula. Show $R = l^2\/(8h_f)$ only as an information column, and print "tangent" when $h_f = 0$.
+ *Report* the sign as push-off or pull-off, and use the larger absolute value of the cases at neighbouring supports for design.
+ *Limits of the formula.* The small-angle form is accurate to a fraction of a newton in the examples above. It gives the force of the wire on the support only; how the steady arm and cantilever geometry resolve it is a separate step not covered here.

= Check your understanding

#grid(columns: (1fr, 1fr), column-gutter: 10pt,
  callout("try", "Questions")[
    + A support on the left has $b = (+0.2, -0.2, +0.2)$ m on tangent track with $H = 12$ kN and $l = 40$ m each side. What is $F_(R i)$ and is it push-off or pull-off?
    + A 25 m span has a versine of 0.10 m. What is $R$?
    + Why can you not just add the left and right radii and divide by two?
    + The track curves left, the supports stand on the right, and the wire at support $i$ is right of the axis ($b_i = +b$). Do stagger and curve add or oppose?
  ],
  callout("note", "Answers")[
    + $F = 12000 times [ (-0.2 - 0.2)/40 + (-0.2 - 0.2)/40 ] = -240$ N: *pull-off* (the wire sits nearer the support than its neighbours, so it pulls the clamp away from the support).
    + $R = l^2\/(8 h_f) = 625\/0.8 = 781$ m.
    + Each span contributes its own $H l_k\/(2 R_k)$. Averaging $R$ gives a different answer whenever spans or radii differ (section 8).
    + They *add* (case 5): the wire sits on the support's side of the axis, so the stagger pulls away from the support, and the support is on the outside of the curve, so the curve pulls away too.
  ],
)

#v(6pt)
#text(8pt, fill: luma(110))[Numbers in the tables are computed by `radial_check.py` from the formulas in this note; nothing is typed in by hand. Scratch teaching note, not a design document.]
