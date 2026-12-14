// =============================================================================
//  calc-report-to-typst : shared helpers
//  Provides: setup, clause, both, sh, callout, step, result, verdict, symbols, sheet, roadmap, ratio-bar, fig, dimline (cetz).
//  Usage (from a doc in the same folder as lib.typ, or adjust the path):
//      #import "lib.typ": *
//      #show: setup.with(title: "...", subtitle: "...", source: "...", codes: "ACI 318-19M")
// =============================================================================

#import "@preview/cetz:0.4.2": draw
#let c-navy  = rgb("#1f3a5f")
#let c-blue  = rgb("#2c5282")
#let c-green = rgb("#2f855a")
#let c-red   = rgb("#c53030")
#let c-amber = rgb("#b7791f")
#let c-grey  = luma(245)

#let step-counter = counter("step")  // reset at every level-1 heading (one major check)

// Heading spacing (above/below): H1 2.6em/1.4em, H2 1.8em/1.0em, H3 1.2em/0.7em. Raise or lower these three pairs to tighten or loosen the page.
// ---- page / text setup, title block ----------------------------------------
#let setup(title: "", subtitle: "", source: "", codes: "", body) = {
  set page(
    paper: "a4", margin: (x: 20mm, y: 22mm), numbering: "1 / 1",
    header: context {
      if counter(page).get().first() > 1 [
        #set text(size: 8.5pt, fill: luma(110))
        #title #h(1fr) #codes
        #line(length: 100%, stroke: 0.4pt + luma(190))
      ]
    },
  )
  set text(font: "New Computer Modern", size: 10.5pt, lang: "en")
  set par(justify: true, leading: 0.62em, spacing: 0.9em)
  set heading(numbering: "1.1")
  show heading.where(level: 1): it => {
    step-counter.update(0)
    v(2.6em, weak: true)
    set text(size: 15pt, weight: "bold", fill: c-navy)
    block(width: 100%, below: 1.4em)[#it #v(-0.5em) #line(length: 100%, stroke: 1pt + c-navy)]
  }
  show heading.where(level: 2): it => {
    v(1.8em, weak: true); set text(size: 12pt, weight: "bold", fill: c-blue); block(below: 1.0em, it)
  }
  show heading.where(level: 3): it => {
    v(1.2em, weak: true); set text(size: 10.5pt, weight: "bold", fill: c-blue.darken(10%)); block(below: 0.7em, it)
  }
  set math.equation(numbering: none)
  set table(stroke: 0.5pt + luma(170), inset: 6pt)
  set figure(supplement: none)

  align(center)[
    #text(size: 22pt, weight: "bold", fill: c-navy)[#title] \
    #v(2pt) #text(size: 12pt, fill: luma(90))[#subtitle] #v(6pt)
    #text(size: 9.5pt, fill: luma(110))[Source: #source \ Code basis: #codes]
  ]
  v(4pt); line(length: 100%, stroke: 0.8pt + luma(160))
  body
}

// ---- code-clause citation chip ---------------------------------------------
// #clause("22.6.5.2")            one code
// #clause("22.6.5.2", "11.11.2.1", a: "ACI 318-19", b: "ACI 318-11")   two editions
#let clause(n1, n2: none, a: "ACI 318-19", b: "ACI 318-11") = box(
  fill: rgb("#ebf4ff"), stroke: 0.5pt + rgb("#90cdf4"), radius: 3pt,
  inset: (x: 5pt, y: 2.5pt),
  text(size: 8.5pt)[*#a* #n1 #if n2 != none [#h(4pt) | #h(4pt) *#b* #n2]],
)

// ---- callout: kind = "note" | "ok" | "warn" | "idea" -------------------------
#let callout(kind: "note", title: none, body) = {
  let col = if kind == "ok" { c-green } else if kind == "warn" { c-amber }
            else if kind == "idea" { rgb("#6b46c1") } else { c-blue }
  block(width: 100%, breakable: false, fill: col.lighten(90%), stroke: (left: 3pt + col),
    inset: (x: 10pt, y: 8pt), radius: (right: 3pt))[
    #if title != none [#text(weight: "bold", fill: col)[#title] \ ]
    #body
  ]
}

// ---- numbered step inside a check -------------------------------------------
#let step(title, body) = {
  step-counter.step()
  block(width: 100%, breakable: false, above: 1.5em, below: 0.6em)[
    #grid(columns: (auto, 1fr), column-gutter: 8pt, align: horizon,
      box(fill: c-blue, radius: 50%, width: 1.6em, height: 1.6em,
        align(center + horizon, text(fill: white, weight: "bold", size: 9pt, context step-counter.display()))),
      text(weight: "bold", size: 11pt, title))
    #pad(left: 2.1em)[#set par(justify: false); #body]
  ]
}

// ---- generic result line -----------------------------------------------------
#let result(body) = block(width: 100%, fill: c-grey, inset: 8pt, radius: 3pt,
  stroke: 0.5pt + luma(200), align(center, body))

// ---- demand / capacity verdict ------------------------------------------------
// #verdict([M_u], 120, [phi M_n], 150, "kNm")   -> pass/fail band with ratio
#let verdict(dsym, d, csym, c, unit, digits: 2) = {
  let r = d / c
  let pass = r <= 1.0
  let col = if pass { c-green } else { c-red }
  block(width: 100%, breakable: false, fill: col.lighten(88%), stroke: 0.8pt + col,
    radius: 3pt, inset: 8pt)[
    #grid(columns: (1fr, auto), align: horizon,
      [Demand #dsym = *#calc.round(d, digits: digits) #unit* #h(8pt) vs #h(8pt) Capacity #csym = *#calc.round(c, digits: digits) #unit* \
       Ratio demand/capacity = *#calc.round(r, digits: 3)*],
      text(size: 14pt, weight: "bold", fill: col)[#if pass [PASS] else [FAIL]])
  ]
}

// ---- symbol table --------------------------------------------------------------
// #symbols((
//   ($f'_c$, "Concrete cylinder strength", "28", "MPa", "Given"),
//   ...
// ))
#let symbols(rows, caption: none) = {
  let th(t) = text(fill: white, weight: "bold")[#t]
  figure(
    table(columns: (auto, 1fr, auto, auto, auto), align: (center, left, right, left, left),
      fill: (_, row) => if row == 0 { c-blue } else if calc.odd(row) { c-grey } else { white },
      table.header(th[Symbol], th[Meaning], th[Value], th[Unit], th[Source]),
      ..rows.flatten()),
    caption: caption, kind: table)
}

// ---- "from the sheet" stamp: marks numbers copied from the PDF vs re-computed ----
#let sheet(body) = box(fill: rgb("#fffaf0"), stroke: 0.4pt + c-amber, radius: 2pt,
  inset: (x: 3pt, y: 1.5pt), text(size: 8.5pt, fill: c-amber)[sheet: #body])

// ---- check-roadmap box (put one at top of every major section) --------------------
#let roadmap(..items) = block(width: 100%, fill: c-grey, stroke: 0.5pt + luma(200),
  radius: 3pt, inset: 8pt)[
  #text(weight: "bold")[Checks in this part]
  #for (i, it) in items.pos().enumerate() [ \ #text(fill: c-blue, weight: "bold")[#(i + 1).] #it ]
]

// ---- shared small helpers (added after the pedestal + footing runs) -------------
// clause chip for two editions: both("318-11 no.", "318-19 no.")
#let both(c11, c19) = clause(c19, n2: c11, a: "ACI 318-19", b: "ACI 318-11")
// "sheet: p. 5-7" stamp
#let sh(p) = sheet[p. #p]
// horizontal ratio bar, full width = 1.0 (green <= 1, red > 1)
#let ratio-bar(r, w: 6cm) = {
  let col = if r <= 1.0 { c-green } else { c-red }
  box(width: w, height: 0.42cm, stroke: 0.5pt + luma(150), fill: luma(250), {
    place(left, rect(width: calc.min(r, 1.0) * w, height: 100%, fill: col.lighten(35%), stroke: none))
  })
}
// figure wrapper so captions numbered as "Figure n"
#let fig(body, cap) = figure(body, caption: cap, kind: image)
// cetz dimension line (call inside canvas). rot: true for vertical lines, label rotated.
#let dimline(p, q, txt, side: "south", gap: 0.12, rot: false, dx: 0.2) = {
  import draw: *
  line(p, q, mark: (start: ">", end: ">", scale: 0.55, fill: black), stroke: 0.5pt)
  let mid = ((p.at(0) + q.at(0)) / 2, (p.at(1) + q.at(1)) / 2)
  if rot {
    content((mid.at(0) + dx, mid.at(1)), text(size: 8pt, txt), angle: 90deg, anchor: "center",
      frame: "rect", fill: white, stroke: none, padding: 0.03)
  } else {
    content(mid, text(size: 8pt, txt), anchor: side, padding: gap)
  }
}
