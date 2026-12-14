// Member utilisation report: Drop Tube Cantilever
// Data comes from 090-runs/drop-tube/results.json (written by handcheck.py).
// Build:  typst compile --root ../.. report.typ ../../090-runs/drop-tube/utilisation.pdf

#let data = json("/090-runs/drop-tube/results.json")
#let tube = data.tube
#let wire = data.wire
#let params = data.params
#let members = data.members
#let titles = data.load_titles

// ---- helpers ---------------------------------------------------------------
#let fmt(x, d: 2) = {
  if x == none { return "-" }
  let r = calc.round(x, digits: d)
  let s = str(r)
  if d == 0 { return s.split(".").at(0) }
  let parts = if s.contains(".") { s.split(".") } else { (s, "") }
  let frac = parts.at(1)
  while frac.len() < d { frac += "0" }
  parts.at(0) + "." + frac
}

#let blue = rgb("#dbe9f7")
#let green = rgb("#2e8b57")
#let red = rgb("#c0392b")
#let amber = rgb("#d68910")

#let util-bar(u) = {
  let w = 3.2cm
  let f = calc.min(u, 1.0)
  stack(dir: ltr,
    box(width: w * f, height: 6pt, fill: if u > 1.0 { red } else if u > 0.8 { amber } else { green }),
    box(width: w * (1.0 - f), height: 6pt, fill: luma(225)))
}

#let status-cell(s) = text(weight: "bold", fill: if s == "PASS" { green } else { red }, s)

#let member-by-id(id) = members.filter(m => m.member == id).first()

#let page-of(id) = context {
  str(counter(page).at(label("calc-" + str(id))).first())
}

// ---- page setup ------------------------------------------------------------
#set page(
  paper: "a4",
  margin: (x: 18mm, y: 20mm),
  header: context {
    if counter(page).get().first() > 1 [
      #set text(8pt, fill: luma(110))
      Drop Tube Cantilever (KVDT2): member utilisation report #h(1fr) #data.std_file
      #line(length: 100%, stroke: 0.4pt + luma(180))
    ]
  },
  footer: context [
    #set text(8pt, fill: luma(110))
    #h(1fr) Page #counter(page).display() of #counter(page).final().first()
  ],
)
#set text(font: "Arial", size: 9.5pt)
#set par(justify: false, leading: 0.6em)
#set heading(numbering: "1.1")
#show heading.where(level: 1): it => { v(0.8em); text(13pt, it); v(0.2em) }
#show heading.where(level: 2): it => { v(0.5em); text(11pt, it); v(0.1em) }

// ---- title -----------------------------------------------------------------
#align(left)[
  #text(20pt, weight: "bold")[Drop Tube Cantilever \ Member Utilisation Report]
  #v(2pt)
  #text(10pt, fill: luma(90))[
    Model: *#data.std_file* #h(8pt) STAAD.Pro analysis: #data.analysis.return_string \
    Generated #datetime.today().display("[day] [month repr:short] [year]") from STAAD member forces
    (#data.converted_from converted to m, kN, kN.m).
  ]
]
#v(4pt)
#block(fill: blue, inset: 6pt, radius: 3pt, width: 100%)[
  *How to read this report.* Rows shaded blue are *hand-checked* ("HAND"): STAAD has no EN 1999
  aluminium module, so tubes and wires were checked from STAAD member forces using the method of the
  previous cantilever report and Kiessling et al. (Cl. 13.4.2). The worked calculations are in
  Section 3 (page numbers in the table). Unshaded rows were checked by STAAD (EN 1993-1-1).
]

= Utilisation summary

#let rows = members.map(m => {
  let hand = m.hand_checked
  let fill = if hand { blue } else { none }
  (
    table.cell(fill: fill)[#m.member],
    table.cell(fill: fill)[#(str(m.start_node) + "-" + str(m.end_node))],
    table.cell(fill: fill)[#fmt(m.length, d: 2)],
    table.cell(fill: fill)[#m.section],
    table.cell(fill: fill)[#if hand [*HAND* (p. #page-of(m.member))] else [STAAD EC3]],
    table.cell(fill: fill)[#fmt(m.utilisation, d: 3)],
    table.cell(fill: fill)[#util-bar(m.utilisation)],
    table.cell(fill: fill)[#status-cell(m.status)],
    table.cell(fill: fill)[#if m.note.contains("SLACK") [slack] else [ULS #m.governing_lc]],
  )
}).flatten()

#table(
  columns: (auto, auto, auto, 1fr, auto, auto, auto, auto, auto),
  align: (center, center, right, left, left, right, left, center, center),
  stroke: 0.4pt + luma(170),
  inset: 4pt,
  table.header([*Mem*], [*Nodes*], [*L (m)*], [*Section*], [*Check*], [*Util.*], [*0 to 1*], [*Status*], [*Governing*]),
  ..rows,
)

#v(4pt)
#set text(8.5pt)
Utilisation = largest value over the factored (ULS) combinations 7, 8, 9 and 14 and, for tubes, over
9 stations per member. Load combinations: #data.uls_cases.map(c => [*#c* #titles.at(str(c))]).join([; ]).

#let slack = members.filter(m => m.note.contains("SLACK"))
#if slack.len() > 0 [
  #v(4pt)
  #block(stroke: 0.8pt + amber, inset: 6pt, radius: 3pt, width: 100%)[
    *Observation: slack wire.* #slack.map(m => [Wire #m.member: #m.note.replace("SLACK: ", "")]).join([ ])
    A tension-only wire that goes slack carries no load; the arm is then resisting that load alone.
    Kiessling (Cl. 13.4.2.1) says a slack dropper "should be avoided" and, where necessary, replaced by a strut.
    The wire utilisation above is therefore low or zero by construction and does not by itself show the wire is useful.
  ]
]

= Basis and assumptions

+ *Units.* STAAD returned inch/kip base units; results converted to m, kN, kN.m (checked against the model self-weight).
+ *Sign convention.* Axial force positive = compression; checked on the hanging mast member under self weight.
+ *Tube material.* AlMgSi1 F31: $E = #fmt(tube.e, d: 0)$ N/mm², $gamma_"M1" = #fmt(tube.gamma_m, d: 1)$ (EN 50119 as used in the previous report).
  $f_y$ follows the previous report's Table 1: #data.tubes.keys().map(k => [#k: #fmt(data.tubes.at(k).fy, d: 0) N/mm²]).join([, ]) (thinner wall, lower strength).
  Registration arm (member 8) and steady arm (member 10) are 42 x 4, as in the previous report; all other tubes are 55 x 6.
+ *Section data corrected (55x6 only).* The previous report (Table 1) and Kiessling Table 13.5 give the 55x6 plastic section modulus
  as #fmt(tube.w_pl_report / 1000, d: 3) x10³ mm³. Computed from geometry it is *#fmt(tube.w_pl / 1000, d: 3) x10³ mm³*
  (the 42x4 value in the same table matches geometry, so this looks like a transposed digit). The computed value is used;
  $M_("Rd")$ = #fmt(tube.m_rd, d: 2) kN.m instead of the report's #fmt(tube.m_rd_report, d: 2) kN.m (about 2% lower).
+ *Shear area.* $A_v = 2A/pi$ for a circular tube (EN 1993-1-1 6.2.6), giving $V_("Rd")$ = #fmt(tube.v_rd, d: 1) kN (55x6).
  The previous report used $A_v = A$ (#fmt(tube.v_rd_report, d: 1) kN), which is unconservative. Shear does not govern.
+ *Buckling length.* $L_("cr") = K L$ with $K = #fmt(params.k_buckle, d: 1)$ and $L$ the member length (as Kiessling Cl. 13.8.4).
  This is conservative for members restrained by the framing.
+ *Wire strength is ASSUMED.* The wire is 6 mm solid stainless; its strength is not given in the source documents.
  $f_u = #fmt(params.wire_fu_assumed, d: 0)$ N/mm² has been assumed with $gamma_"M" = #fmt(wire.gamma_m, d: 1)$ (metallic rope).
  *Confirm against the wire specification.*
+ *Deflection* (end of Section 3) uses STAAD section deflections and is indicative; confirm the reference (member chord) before relying on it.
+ *Not covered:* connections, clamps, fatigue, short-circuit, and ice (no ice load in this model).

= Hand-check calculations

#let tube-props(tube) = [
== Aluminium tube OD #fmt(tube.d_out, d: 0) / ID #fmt(tube.d_out - 2 * tube.t, d: 0) mm (t = #fmt(tube.t, d: 0) mm): section properties and resistances

#table(
  columns: (1fr, auto, auto),
  align: (left, right, left),
  stroke: 0.4pt + luma(170), inset: 4pt,
  [Outer diameter $D$, wall thickness $t$, inner $d$], [#fmt(tube.d_out, d: 0) / #fmt(tube.t, d: 0) / #fmt(tube.d_in, d: 0)], [mm],
  [Area $A = pi/4 (D^2 - d^2)$], [#fmt(tube.area, d: 1)], [mm²],
  [Second moment $I = pi/64 (D^4 - d^4)$], [#fmt(tube.inertia, d: 0)], [mm⁴],
  [Radius of gyration $i = sqrt(I\/A)$], [#fmt(tube.radius_gyration, d: 2)], [mm],
  [Elastic modulus $W_("el") = I\/(D\/2)$], [#fmt(tube.w_el, d: 0)], [mm³],
  [Plastic modulus $W_("pl") = (D^3 - d^3)/6$], [#fmt(tube.w_pl, d: 0)], [mm³],
  [Shear area $A_v = 2A/pi$], [#fmt(tube.av, d: 1)], [mm²],
)

$ N_("Rd") = (A f_y)/gamma_"M1" = (#fmt(tube.area, d: 1) times #fmt(tube.fy, d: 0))/#fmt(tube.gamma_m, d: 1) = #fmt(tube.n_rd, d: 1) " kN" $
$ M_("Rd") = (W_("pl") f_y)/gamma_"M1" = (#fmt(tube.w_pl, d: 0) times #fmt(tube.fy, d: 0))/#fmt(tube.gamma_m, d: 1) = #fmt(tube.m_rd, d: 3) " kN.m" $
$ V_("Rd") = (A_v f_y)/(sqrt(3) gamma_"M1") = (#fmt(tube.av, d: 1) times #fmt(tube.fy, d: 0))/(sqrt(3) times #fmt(tube.gamma_m, d: 1)) = #fmt(tube.v_rd, d: 1) " kN" $
$ lambda_1 = pi sqrt(E/f_y) = pi sqrt(#fmt(tube.e, d: 0)/#fmt(tube.fy, d: 0)) = #fmt(tube.lambda_1, d: 1) $

]

#for k in data.tubes.keys() { tube-props(data.tubes.at(k)) }

*Interaction checks* (Kiessling Eq. 13.26 and 13.30, with $alpha = #fmt(params.alpha, d: 2)$, $beta_"M" = #fmt(params.beta_m, d: 1)$):

Tension: $ N_("Ed")/N_("Rd") + M_("Ed")/M_("Rd") <= 1 $
Compression: $ N_("Ed")/(chi N_("Rd")) + k M_("Ed")/M_("Rd") <= 1 $
with $ overline(lambda) = lambda/lambda_1, quad Phi = 0.5 (1 + alpha (overline(lambda) - 0.2) + overline(lambda)^2), quad chi = 1/(Phi + sqrt(Phi^2 - overline(lambda)^2)) $
$ mu = chi (2 beta_"M" - 4) + W_("pl")/W_("el") - 1 <= 0.9, quad k = 1 - (mu N_("Ed"))/(chi A f_y) <= 1.5 $
$M_("Ed")$ is the resultant of $M_y$ and $M_z$ (circular section); $N_("Ed")$ positive in compression.

#let tube-calc(m) = {
  let g = m.governing_check
  let tube = data.tubes.at(m.tube_key)
  [
    #v(0.8em)
    #[== Member #m.member: aluminium tube #fmt(tube.d_out, d: 0) x #fmt(tube.t, d: 0) (HAND CHECK) #metadata(none)#label("calc-" + str(m.member))]
    Nodes #m.start_node to #m.end_node, length $L$ = #fmt(m.length, d: 3) m. Governing combination:
    *ULS #g.load_case* #titles.at(str(g.load_case)), at $x$ = #fmt(g.distance, d: 3) m from the start node.

    #table(
      columns: (auto, auto, auto, auto, auto, auto, auto),
      align: (center, right, right, right, right, right, center),
      stroke: 0.4pt + luma(170), inset: 4pt,
      table.header([*ULS*], [*N compr. (kN)*], [*N tens. (kN)*], [*M max (kN.m)*], [*V max (kN)*], [*Interaction*], [*Status*]),
      ..m.lc_table.map(r => (
        [#r.load_case], [#fmt(r.n_comp_max, d: 2)], [#fmt(r.n_tens_max, d: 2)],
        [#fmt(r.m_max, d: 3)], [#fmt(r.v_max, d: 2)], [#fmt(r.interaction, d: 3)],
        [#status-cell(if r.interaction <= 1.0 { "PASS" } else { "FAIL" })],
      )).flatten(),
    )

    *Design actions at the governing station:*
    $N_("Ed")$ = #fmt(g.n_ed, d: 3) kN (#if g.regime == "compression" [compression] else if g.regime == "tension" [tension] else [nil]),
    $M_("Ed")$ = #fmt(g.m_ed, d: 3) kN.m,
    $V_("Ed")$ = #fmt(g.v_ed, d: 3) kN.

    #if g.regime == "compression" [
      *Compression: buckling reduction* ($L_("cr")$ = #fmt(g.length_cr, d: 3) m)
      $ lambda = L_("cr")/i = #fmt(g.length_cr * 1000, d: 0)/#fmt(tube.radius_gyration, d: 2) = #fmt(g.slenderness, d: 1), quad overline(lambda) = #fmt(g.slenderness, d: 1)/#fmt(tube.lambda_1, d: 1) = #fmt(g.slenderness_rel, d: 3) $
      $ Phi = #fmt(g.phi, d: 3), quad chi = #fmt(g.chi, d: 4), quad N_(b,"Rd") = chi N_("Rd") = #fmt(g.n_b_rd, d: 2) " kN" $
      $ mu = #fmt(g.mu, d: 3), quad k = #fmt(g.k, d: 3) $
      $ N_("Ed")/N_(b,"Rd") + k M_("Ed")/M_("Rd") = #fmt(g.n_ed, d: 3)/#fmt(g.n_b_rd, d: 2) + #fmt(g.k, d: 3) times #fmt(g.m_ed, d: 3)/#fmt(tube.m_rd, d: 3) = #fmt(g.axial_ratio, d: 3) + #fmt(g.moment_ratio, d: 3) = #fmt(g.interaction, d: 3) $
    ] else [
      *Tension (or nil axial) interaction:*
      $ N_("Ed")/N_("Rd") + M_("Ed")/M_("Rd") = #fmt(calc.abs(g.n_ed), d: 3)/#fmt(tube.n_rd, d: 1) + #fmt(g.m_ed, d: 3)/#fmt(tube.m_rd, d: 3) = #fmt(g.axial_ratio, d: 3) + #fmt(g.moment_ratio, d: 3) = #fmt(g.interaction, d: 3) $
    ]

    *Shear:* $V_("Ed")/V_("Rd")$ = #fmt(g.v_ed, d: 3)/#fmt(tube.v_rd, d: 1) = #fmt(g.shear_ratio, d: 3) #h(1fr) *Result: utilisation #fmt(m.utilisation, d: 3), #status-cell(m.status)*
  ]
}

#for m in members.filter(m => m.hand_checked and m.section.contains("tube")) { block(breakable: false, tube-calc(m)) }

// ---- wires -----------------------------------------------------------------
#let wire-calc(m) = [
  #v(0.8em)
  #[== Member #m.member: wire, modelled as tension-only rod (HAND CHECK) #metadata(none)#label("calc-" + str(m.member))]
  Nodes #m.start_node to #m.end_node, length #fmt(m.length, d: 3) m, 6 mm solid round, tension-only.

  $ N_("Rd") = (A f_u)/gamma_"M" = (#fmt(wire.area, d: 1) times #fmt(wire.fu, d: 0))/#fmt(wire.gamma_m, d: 1) = #fmt(wire.n_rd, d: 2) " kN" quad "(f" _u " ASSUMED)" $

  #table(
    columns: (auto, auto, auto, auto, auto),
    align: (center, right, right, right, center),
    stroke: 0.4pt + luma(170), inset: 4pt,
    table.header([*ULS*], [*Tension (kN)*], [*Util. $N/N_("Rd")$*], [*State*], [*Combination*]),
    ..m.lc_table.map(r => (
      [#r.load_case], [#fmt(r.n_tens_max, d: 3)], [#fmt(r.interaction, d: 4)],
      [#if r.wire_active [active] else [#text(fill: amber)[*slack*]]], [#titles.at(str(r.load_case))],
    )).flatten(),
  )

  *Result:* governing utilisation #fmt(m.utilisation, d: 4) (ULS #m.governing_lc), #status-cell(m.status).
  #if m.note != "" [ #text(fill: amber)[#m.note] ]
]
#for m in members.filter(m => m.hand_checked and lower(m.section).contains("wire")) { block(breakable: false, wire-calc(m)) }

// ---- deflection ------------------------------------------------------------
#pagebreak(weak: true)
== Deflection of tubes (SLS, indicative)

Limit: $delta_("max") = L/100$, a rule of thumb from the previous report (5.1: "taken from other railways organizations").
EN 50119 cl. 6.4.5 gives no numeric limit and leaves it to the purchaser specification, so confirm the limit with KTMB.
Values are STAAD section deflections
over the serviceability combinations #data.sls_cases.map(c => str(c)).join(", "). Confirm that STAAD's section
deflection is measured relative to the member chord before relying on these.

#table(
  columns: (auto, auto, auto, auto, auto, auto, auto),
  align: (center, right, right, right, center, center, center),
  stroke: 0.4pt + luma(170), inset: 4pt,
  table.header([*Mem*], [*L (m)*], [*$delta$ (mm)*], [*Limit L/100 (mm)*], [*Ratio*], [*SLS case*], [*Status*]),
  ..members.filter(m => m.deflection_max != none).map(m => (
    [#m.member], [#fmt(m.length, d: 2)], [#fmt(m.deflection_max * 1000, d: 2)],
    [#fmt(m.deflection_limit * 1000, d: 1)],
    [#fmt(m.deflection_ratio, d: 3)], [#m.deflection_lc],
    [#status-cell(if m.deflection_ratio <= 1.0 { "PASS" } else { "FAIL" })],
  )).flatten(),
)

// ---- appendix --------------------------------------------------------------
#pagebreak(weak: true)
= Appendix A: peak actions per member and ULS combination

Largest axial compression, axial tension, resultant moment and resultant shear over the member (9 stations).
All values in kN and kN.m. For hand-checked members the last column is the interaction ratio.

#table(
  columns: (auto, auto, auto, auto, auto, auto, auto),
  align: (center, center, right, right, right, right, right),
  stroke: 0.4pt + luma(170), inset: 3.5pt,
  table.header([*Mem*], [*ULS*], [*N compr.*], [*N tens.*], [*M*], [*V*], [*Interaction*]),
  ..members.map(m => m.lc_table.map(r => {
    let fill = if m.hand_checked { blue } else { none }
    (
      table.cell(fill: fill)[#m.member #if m.hand_checked [(H)]],
      table.cell(fill: fill)[#r.load_case],
      table.cell(fill: fill)[#fmt(r.n_comp_max, d: 3)],
      table.cell(fill: fill)[#fmt(r.n_tens_max, d: 3)],
      table.cell(fill: fill)[#fmt(r.m_max, d: 3)],
      table.cell(fill: fill)[#fmt(r.v_max, d: 3)],
      table.cell(fill: fill)[#if m.hand_checked [#fmt(r.interaction, d: 3)] else [see STAAD]],
    )
  }).flatten()).flatten(),
)
(H) = hand-checked.
