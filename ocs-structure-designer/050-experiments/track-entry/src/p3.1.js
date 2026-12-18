/* Prototype 3.1 — Hotbar, refined: one compact "next mast" row with a typeable/scrubbable span, no preset hotbar, no under-side orbit. */
(function () {
const { h, $, fmtCh, parseCh, fm, state: st } = TK;
TK.noWireRow = true;   // the mast window leaves out the "wire on" row (the stagger side is set on the Span Geometry sketch)
TK.header();
{ const tn = document.getElementById("tname"); if (tn) {
  const sync = () => { document.title = tn.value.trim() ? tn.value.trim() + " · Track Alignment" : "Track Alignment"; };
  tn.addEventListener("focus", () => setTimeout(() => tn.select(), 0));
  const mir = h("span", { style: "position:absolute;visibility:hidden;white-space:pre;left:-9999px;top:0" }); document.body.append(mir);
  const fit = () => { const cs = getComputedStyle(tn); mir.style.font = cs.font; mir.style.letterSpacing = cs.letterSpacing; mir.textContent = tn.value || tn.placeholder; tn.style.width = Math.ceil(mir.getBoundingClientRect().width) + 3 + "px"; };
  tn.addEventListener("input", fit); fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  tn.addEventListener("input", sync); tn.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === "Escape") tn.blur(); }); sync(); } }
const body = $("#pbody"), foot = $("#pfoot");
let dir = 1, cur = 55;

/* -------- minimalist figures */
const G = "#7b8c9d", D = G, A = G, T = "#12807f";   // one grey for every line; teal only on the dimension label
const PTOP = -24;   // top of the mast T, well above the track so its name can run up beside it
const PBOT = 26 - PTOP;   // a right-hand mast hangs the same length below the track
const post = (x, col, dash, dn, cy = 13) => { const tip = dn ? PBOT : PTOP, s0 = (cy - 13) * (tip - 13) > 0 ? cy : 13; return `${cy !== 13 ? `<path d="M${x} 13V${cy}" stroke="${col}" stroke-width="1.4" stroke-opacity=".5"/>` : ""}<path d="M${x} ${s0}V${tip}" stroke="${col}" stroke-width="1.4" stroke-linecap="round"${dash ? ' stroke-dasharray="2.5 3"' : ""}/><path d="M${x - 2.5} ${tip}H${x + 2.5}" stroke="${col}" stroke-width="1.4" stroke-linecap="round"${dash ? ' stroke-dasharray="2.5 3"' : ""}/><circle cx="${x}" cy="${cy}" r="2.6" fill="${col}"${dash ? ' fill-opacity=".2" stroke="' + col + '" stroke-width=".85"' : ""}/>`; };
const spanFig = h("div", { class: "fig spanfig" }), figSvg = h("div", { class: "figsvg" });
/* versine of the span about to be created, as on the layout plan: a number with an arc on the side the track bends to.
   nv.cv is the bend relative to increasing chainage ("L"/"R"); h = 0 means straight. Carried on to the next span after placing. */
const nv = { h: 0, cv: "L", side: "L", st: 0, ss: "R" };   // ss: which side of the track the wire is staggered to (independent of the mast side; L = above in the sketch)   // st: stagger at the new mast (mm, 0-500)   // side: which side of the track the new mast stands (L = above the track in the sketch, chainage increasing to the right)
const bowl = () => (nv.cv === "L") === (dir > 0);   // in the sketch: left of travel is up when chainage runs right, so a left bend is a bowl (arc under the number)
// arc width: the label's width, never less than a 3-digit "000 mm" (the label stays centred over it)
// arc / bar width follows the digits: the number's width plus a quarter digit of overhang each side (1 digit = 1.5x, as the 0 mm bars)
const arcW = () => { const ls = Math.abs(parseFloat(getComputedStyle(vsIn).letterSpacing) || 0), n = Math.max(1, vsIn.value.length), nw = vsIn.offsetWidth - 2 + ls, cw = nw / n || 7; return Math.max(8, Math.round(nw + cw / 2)); };
const inkCtx = document.createElement("canvas").getContext("2d");
let wasZero = true, fadeT = 0, shownH = 0, tweenRaf = 0, tweenNext = false, tweenTo = null, shownW = null, shownX = 0;
// depth follows the versine; thickness grows from the 0 mm bar weight to nominal by 200 mm
const setVk = hv => vsBox.style.setProperty("--vk", (Math.min(1, Math.max(0, hv) / 100) * 100).toFixed(1) + "%");   // grey at 0 mm -> black at 100 mm
const arcFor = (up, w, hv) => arcSvg(up, w, hv > 0 ? 1 + 2.4 * Math.min(1, hv / VMAX) : 0, .96 + (1.44 - .96) * Math.min(1, hv / 200));
function paintOffLater() { const off = bowl() ? vsTop : vsBot; off.innerHTML = arcFor(off === vsTop, shownW || arcW(), nv.h); off.style.width = (shownW || arcW()) + "px"; off.style.transform = (off === vsTop ? vsBot : vsTop).style.transform; }
function placeVsCap() {
  const fr = spanFig.getBoundingClientRect(); if (!fr.height) return;
  const topShown = !(nv.h > 0) || !bowl(), p = topShown && vsTop.querySelector("path");   // at 0 mm the top bar is always drawn (dark or faint)
  let y; if (p) y = p.getBoundingClientRect().top - ((parseFloat(p.getAttribute("stroke-width")) || 1) / 2);
  else y = vsIn.getBoundingClientRect().top;   // 4 px clear of the number's box (its selection highlight), so the caption never crowds it
  vsCap.style.top = (y - fr.top - 4) + "px";   // a fixed 4 px gap above it
}
function drawArcs() {
  const zero = !(nv.h > 0), w = arcW();
  // where the arc should end up, in the sketch's own coordinates: centred on the digits' ink, measured from the font
  const cs = getComputedStyle(vsIn), cx = inkCtx; cx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; if ("letterSpacing" in cx) cx.letterSpacing = cs.letterSpacing;
  const m = cx.measureText(vsIn.value || "0"), inkC = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
  const fr = spanFig.getBoundingClientRect(), ir = vsIn.getBoundingClientRect(), ic = ir.left + ir.width / 2 - fr.left, tx = ir.left - fr.left + inkC;
  const put = (el, ww, xx) => { el.style.width = ww + "px"; el.style.transform = `translateX(${xx - ic}px)`; };   // arcs sit centred on the input by layout; shift to xx
  // leaving 0 mm: the unused bar keeps its flat shape and eases out, instead of turning into a second arc for a moment
  const off = bowl() ? vsTop : vsBot, on = off === vsTop ? vsBot : vsTop, leaving = !zero && wasZero, fading = leaving || off.classList.contains("fade");
  if (!fading) { off.innerHTML = arcFor(off === vsTop, w, nv.h); put(off, w, tx); }   // the unused side goes straight to its final state
  const draw = (hv, ww, xx) => { on.innerHTML = arcFor(on === vsTop, ww, hv); put(on, ww, xx); setVk(hv); placeVsCap(); };
  cancelAnimationFrame(tweenRaf);
  const moved = shownW != null && (shownH !== nv.h || Math.abs(shownW - w) > .1 || Math.abs(shownX - tx) > .1);
  if (tweenNext && !TK.noAnim && moved) {   // typed jump: depth, weight, colour, width and position move together (~0.2 s, ease-out)
    const a = shownH, b = nv.h, w0 = shownW, x0 = shownX, t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 200), e = 1 - Math.pow(1 - k, 3);
      shownH = a + (b - a) * e; shownW = w0 + (w - w0) * e; shownX = x0 + (tx - x0) * e; draw(shownH, shownW, shownX); if (k < 1) tweenRaf = requestAnimationFrame(step); };
    draw(a, w0, x0); tweenRaf = requestAnimationFrame(step);
    tweenTo = b; setTimeout(() => { if (tweenTo === b && (shownH !== b || shownW !== w)) { cancelAnimationFrame(tweenRaf); shownH = b; shownW = w; shownX = tx; draw(b, w, tx); } }, 260);   // frames throttled (hidden tab): land on the final shape anyway
  } else { shownH = nv.h; shownW = w; shownX = tx; draw(nv.h, w, tx); }
  tweenNext = false;
  if (leaving) { off.classList.add("fade"); clearTimeout(fadeT); fadeT = setTimeout(() => { off.classList.remove("fade"); paintOffLater(); }, 260); }
  wasZero = zero;
}
// the arc spans the number + unit; its depth follows the versine (shallow for small values, 0 mm = barely curved)
const arcSvg = (up, w, d, sw = 1.6) => { const y0 = up ? 7 : 1, y1 = up ? 7 - 2 * d : 1 + 2 * d;
  return `<svg viewBox="0 0 ${w} 8" width="${w}" height="8" aria-hidden="true"><path d="M1.5 ${y0}Q${w / 2} ${y1} ${w - 1.5} ${y0}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round"/></svg>`; };
const vsIn = h("input", { class: "vsin", type: "text", name: "span-versine", autocomplete: "off", inputmode: "numeric", spellcheck: "false", "aria-label": "Versine of the new span in mm", title: "Versine (mm): drag sideways to scrub, or click to type; 0 = straight" });
const vsTop = h("button", { class: "varc top", type: "button", title: "Bend this way", "aria-label": "Arc above: bend the other way" }), vsBot = h("button", { class: "varc bot", type: "button", title: "Bend this way", "aria-label": "Arc below: bend the other way" });
const vsBox = h("div", { class: "vs" }, vsTop, h("div", { class: "vrow" }, h("span", { class: "vu pre", "aria-hidden": "true", html: "<i>h</i><sub>f</sub> =" }), vsIn, h("span", { class: "vu post", "aria-hidden": "true" }, "mm")), vsBot);
const dimIn = h("input", { class: "vsin", type: "text", name: "span-dim", autocomplete: "off", inputmode: "decimal", spellcheck: "false", "aria-label": "Track span in metres", title: "Drag sideways to scrub, or click to type" });
const dimBox = h("div", { class: "dimv" }, h("span", { class: "vu pre", "aria-hidden": "true", html: "<i>l</i><sub>i</sub> =" }), dimIn, h("span", { class: "vu", "aria-hidden": "true" }, "m"));
const vsCap = h("div", { class: "vscap", "aria-hidden": "true" }, "Versine");   // tiny caption over the h_f label, centred on the span
const spCap = h("div", { class: "vscap spcap", "aria-hidden": "true" }, "Span");
const stIn = h("input", { class: "vsin", type: "text", name: "mast-stagger", autocomplete: "off", inputmode: "numeric", spellcheck: "false", "aria-label": "Stagger at the new mast in mm", title: "Stagger (mm): drag sideways to scrub, or click to type" });
const stBox = h("div", { class: "stg" }, h("div", { class: "vscap", "aria-hidden": "true" }, "Stagger"), h("div", { class: "dimv" }, h("span", { class: "vu pre", "aria-hidden": "true", html: "<i>b</i><sub>i</sub> =" }), stIn, h("span", { class: "vu", "aria-hidden": "true" }, "mm")));   // the same tiny caption under the l_i label
const exVal = h("span", { class: "vsv" }), exBox = h("div", { class: "stg ex", "aria-hidden": "true" }, h("div", { class: "vscap" }, "Stagger"), h("div", { class: "dimv" }, h("span", { class: "vu pre", html: "<i>b</i><sub>i</sub> =" }), exVal, h("span", { class: "vu" }, "mm")));   // the existing mast's stagger, read-only
spanFig.append(figSvg, vsBox, dimBox, vsCap, spCap, stBox, exBox);
[vsTop, vsBot].forEach(btn => btn.addEventListener("click", () => {   // click either side: the arc moves there (the bend flips); a straight span starts bending with a typical 100 mm
  let wantBowl = btn === vsBot; if (wantBowl === bowl()) wantBowl = !wantBowl;   // clicking the arc itself flips it; clicking the empty side moves it there
  nv.cv = (wantBowl === (dir > 0)) ? "L" : "R"; drawSpanFig();   // at 0 mm the side is kept but has no effect (+0 = -0)
}));
const FA = 72, FK = 140 / 60, FW0 = 80, FWMIN = 40, FWMAX = 220;   // 20 m -> 80 units (clears the h_f label), 80 m -> 220 units
//   // existing mast sits 60 units in; 20 m -> 40 units, 80 m -> 220 units = the right-hand end (3 units per metre); longer spans pin there
const FDRAG = 80, VTOP = 30;   // VTOP: extra room above the track for the labels and the versine   // the sketch's drag handle stops at 80 m (the usual upper span); longer spans are typed or scrubbed
const PX = 1.25;   // px per sketch unit, fixed: widening the panel lengthens the sketch, nothing scales up
let VW = 300, FS = 1;   // sketch width in units; FS stretches the span scale so 80 m still lands at the right-hand end
const fitVW = () => { VW = Math.max(240, (figSvg.clientWidth || 370) / PX); FS = (VW - FA - 30) / 220; };   // 80 m lands 30 units in from the right: room for the centreline mark
const wOf = sp => Math.max(FWMIN * FS, Math.min(FWMAX * FS, (FW0 + (sp - 20) * FK) * FS)), spOf = w => 20 + (w / FS - FW0) / FK;
let ready = false;   // set once the whole page is built (ghost() needs nextCh, defined further down)
function drawSpanFig() { drawSpanFig0(); if (ready) ghost(); }
function drawSpanFig0() {
  fitVW(); const W = wOf(cur), a = dir > 0 ? FA : VW - FA, b = dir > 0 ? a + W : a - W, lo = Math.min(a, b), hi = Math.max(a, b), mid = (lo + hi) / 2;
  const gl = `stroke="${D}" stroke-width="1.7" stroke-linecap="round"`, tl = `stroke="${T}" stroke-opacity=".5" stroke-width="1.7" stroke-linecap="round"`, dt = `stroke="${G}" stroke-width="1.1" stroke-dasharray="1 5" stroke-linecap="round"`;
  const sag = nv.h > 0 ? (bowl() ? 1 : -1) * Math.min(7, 2 + nv.h / 120) : 0, bd = `M${a} 13Q${mid} ${13 + 2 * sag} ${b} 13`,
    bend = `<path class="bendhit" d="${bd}" fill="none" stroke="transparent" stroke-width="12"><title>Click to flip the bend</title></path><path class="bendv" d="${bd}" fill="none" ${tl}/>`;   // wide invisible hit line: click the teal span to flip the bend   // the new span drawn with its bend (exaggerated)
  const RG = 7.8, sl = (x0, x1, yAt, col, op) => { let d = ""; for (let x = Math.ceil(Math.min(x0, x1) / 5) * 5; x <= Math.max(x0, x1); x += 5) { const y = yAt(x); d += `M${x} ${y - 11.7}V${y + 11.7}`; } return `<path d="${d}" stroke="${col}" stroke-opacity="${op}" stroke-width="1"/>`; };
  const rails = (x0, x1, col, op, extra) => `<path d="M${x0} ${13 - RG}H${x1}M${x0} ${13 + RG}H${x1}" stroke="${col}" stroke-opacity="${op}" stroke-width="1.05" stroke-linecap="round"${extra || ""}/>`;
  const TL = 12, TR = VW - 22, oldX = dir > 0 ? [TL, a] : [a, TR], newX = dir > 0 ? [b, TR] : [TL, b];   // track ends; the centreline runs a little past them
  const yBend = x => 13 + 4 * sag * ((x - a) / (b - a)) * (1 - (x - a) / (b - a));
  const span = `${sl(a, b, yBend, T, .28)}<path class="bendhit" d="${bd}" fill="none" stroke="transparent" stroke-width="14"><title>Click to flip the bend</title></path><path d="M${a} ${13 - RG}Q${mid} ${13 - RG + 2 * sag} ${b} ${13 - RG}M${a} ${13 + RG}Q${mid} ${13 + RG + 2 * sag} ${b} ${13 + RG}" class="bendv" fill="none" stroke="${T}" stroke-opacity=".6" stroke-width="1.05"/>`;
  const axisA = `fill="none" stroke="#a9b8c6" stroke-width=".75" stroke-dasharray="8 2.2 1.5 2.2"`;   // thin dash-dot-dash track centreline (follows the bend on the new span)
  const axL = 4, axR = VW - 14, ao = dir > 0 ? [axL, a] : [a, axR], an = dir > 0 ? [b, axR] : [axL, b], cx0 = VW - 9.6, cy0 = 12.2;
  const clMark = `<g class="clmark" fill="none" stroke="#a9b8c6" stroke-width=".8" stroke-linecap="butt" pointer-events="none"><path d="M${cx0 + 2.2} ${cy0 - 2.45}A3.3 3.3 0 1 0 ${cx0 + 2.2} ${cy0 + 2.45}"/><path d="M${cx0} ${cy0 - .6}V${cy0 + 6}H${cx0 + 3.7}"/></g>`;   // the CL (centreline) symbol at the end of the line
  const axis = `<path d="M${ao[0]} 13H${ao[1]}M${an[0]} 13H${an[1]}" ${axisA}/><path d="${bd}" ${axisA} pointer-events="none"/>${clMark}<path d="M${VW - 4.4} 13H${VW - 1}M${VW - 2.7} 11.3V14.7" stroke="#a9b8c6" stroke-width=".8" pointer-events="none"/>`;   // chainage increases to the right
  const line = `${sl(oldX[0], oldX[1], () => 13, G, .45)}${rails(oldX[0], oldX[1], D, .85)}${rails(newX[0], newX[1], G, .8, ' stroke-dasharray="1 4"')}${span}${axis}`;
  // span label styled like the versine number (bold mono, unit small grey Inter), sized in px via the sketch's current scale
  // the span label is an editable overlay (same as the versine): measure it to break the dimension line around it
  const ku = 1 / PX;
  if (document.activeElement !== dimIn) dimIn.value = fm(cur); fitIn(dimIn, 2);
  const tw = (dimBox.offsetWidth || 40) * ku, gap = tw / 2 + 4, inline = hi - lo - 2 > tw + 22;   // text sits in a break of the dimension line when it fits, else just below it
  const DY = 45;   // dimension line, clear of the wider track
  const dl = inline ? `M${lo + 1} ${DY}H${mid - gap}M${mid + gap} ${DY}H${hi - 1}` : `M${lo + 1} ${DY}H${hi - 1}`;
  const arr = `<path d="${dl}" stroke="${A}" stroke-width="1.05"/><path d="M${lo + 6} ${DY - 2.8}L${lo + 1} ${DY}L${lo + 6} ${DY + 2.8}M${hi - 6} ${DY - 2.8}L${hi - 1} ${DY}L${hi - 6} ${DY + 2.8}" fill="none" stroke="${A}" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round"/>`;
  const exDn = (edge() || {}).side === "R", nwDn = nv.side === "R";   // a mast below the track stands in for its own extension line
  const ext = `<path d="${exDn ? "" : `M${a} 28V${DY + 5}`}${nwDn ? "" : `M${b} 28V${DY + 5}`}" stroke="${G}" stroke-width=".7" stroke-dasharray="2 2"/>`;   // starts a small gap clear of the rail
  const H = (inline ? 53 : 58) + 12 + 9 + 3 + 12 + VTOP;   // +12: breathing room under the lowest label   // +9: room for the SPAN caption under the dimension label
  const tag = (x, t, col, dn) => { const hw = t.length * 2.6, tx = Math.max(hw + 3, Math.min(VW - hw - 3, x)), ty = dn ? PBOT + 8.6 : PTOP - 4;   // level, centred on the T's cap (above it, or below when the mast hangs below the track)
    return `<text class="mtag" x="${tx}" y="${ty}" text-anchor="middle" font-size="${7.5 / PX}" font-weight="700" letter-spacing="${.3 / PX}" fill="${col}" fill-opacity=".7" font-family="Inter,system-ui,sans-serif">${t.toUpperCase()}</text>`; };
  const SOFF = 14, sdN = nv.ss === "L" ? -1 : 1, offN = Math.min(SOFF, nv.st / 500 * SOFF), hy = 13 + sdN * offN;   // the handle is the wire: it sits off the centreline by the stagger (L = above, R = below)
  const grip = `<path d="M${b - 11.5} ${hy - 4}L${b - 15.5} ${hy}L${b - 11.5} ${hy + 4}M${b + 11.5} ${hy - 4}L${b + 15.5} ${hy}L${b + 11.5} ${hy + 4}" fill="none" stroke="${T}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${b}" cy="${hy}" r="7.2" fill="${T}"/><path d="M${b - 3.2} ${hy}H${b + 3.2}M${b - 1.5} ${hy - 1.9}L${b - 3.4} ${hy}L${b - 1.5} ${hy + 1.9}M${b + 1.5} ${hy - 1.9}L${b + 3.4} ${hy}L${b + 1.5} ${hy + 1.9}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round"/>`;
  // the new mast's T (stem, cap, name): hover shows a pointer and a small swap badge by the cap; click moves the mast to the other side of the track
  const tip = nwDn ? PBOT : PTOP, sgn = nwDn ? 1 : -1;
  if (document.activeElement !== stIn) stIn.value = String(nv.st); fitIn(stIn, 2);
  const stW = (stBox.offsetWidth || 80) * ku, ssx = VW - b >= Math.max(stW, 53) + 17 ? 1 : -1, ax = b + ssx * 21;   // decided with the 3-digit width, so it does not flip while typing; may borrow a few units of the card padding   // the arrow stands clear of the handle; its label sits just beyond it, on the open side (left near the end)
  const lenN = 6 + nv.st / 500 * 10, tipN = 13 + sdN * lenN, zero = !(nv.st > 0);   // the arrow grows with the stagger: from the centreline out, head pointing away from the track
  const stArr = `<g class="starr${zero ? " zero" : ""}"><title>Click to put the stagger on the other side of the track</title>`
    + `<rect x="${ax - 5}" y="${(sdN < 0 ? tipN - 2 : 13 - 3)}" width="10" height="${lenN + 5}" fill="transparent"/>`
    + `<path d="M${ax - 3.4} 13H${ax + 3.4}" stroke="${T}" stroke-width=".9" stroke-linecap="round"/>`
    + `<path d="M${ax} 13V${tipN - sdN * 3.6}" stroke="${T}" stroke-width="1.15"/><path d="M${ax - 2.5} ${tipN - sdN * 4.6}L${ax} ${tipN}L${ax + 2.5} ${tipN - sdN * 4.6}Z" fill="${T}"/></g>`;
  const em = edge(), odir = dir > 0 ? -1 : 1, axE = a + odir * 15;   // the existing mast's stagger: the same arrow in grey on its outer side, with the value beside it
  let exArr = "";
  if (em) { const sdE = em.ss === "L" ? -1 : 1, lenE = 6 + Math.min(500, em.st || 0) / 500 * 10, tipE = 13 + sdE * lenE;
    exArr = `<g class="exarr${em.st > 0 ? "" : " zero"}" pointer-events="none"><path d="M${axE - 3.4} 13H${axE + 3.4}" stroke="${G}" stroke-width=".9" stroke-linecap="round"/><path d="M${axE} 13V${tipE - sdE * 3.6}" stroke="${G}" stroke-width="1.15"/><path d="M${axE - 2.5} ${tipE - sdE * 4.6}L${axE} ${tipE}L${axE + 2.5} ${tipE - sdE * 4.6}Z" fill="${G}"/></g>`; }
  const ix = nwDn ? -ssx * 27 : -ssx * 8, iy = nwDn ? DY + 9 : tip - sgn * 9;   // a hanging mast: the hint goes outside the dimension line, beside the NEW MAST label   // the flip hint goes on the other side of the stem from the stagger arrow
  const flipT = `<g class="gflip"><title>Click to move the mast to the other side of the track</title>`
    + `<rect x="${b - 8}" y="${nwDn ? 28 : tip - 14}" width="16" height="${nwDn ? tip + 14 - 28 : -2 - (tip - 14)}" fill="transparent"/>`
    + `<rect x="${b - 24}" y="${nwDn ? tip + 2 : tip - 13}" width="48" height="11" fill="transparent"/>`
    + `<path class="gstem" d="M${b} ${(hy - 13) * sgn > 0 ? hy : 13}V${tip}M${b - 2.5} ${tip}H${b + 2.5}" stroke="${T}" stroke-width="1.5" stroke-linecap="round"/>${hy !== 13 ? `<path d="M${b} 13V${hy}" stroke="${T}" stroke-width="1.5" stroke-opacity=".5" pointer-events="none"/>` : ""}${tag(b, "New mast", T, nwDn)}`
    + `<path class="gfi" d="M${b + ix} ${iy + sgn * 6}V${iy - sgn * 6}M${b + ix - 2.6} ${iy - sgn * 3.4}L${b + ix} ${iy - sgn * 6}L${b + ix + 2.6} ${iy - sgn * 3.4}" fill="none" stroke="${T}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></g>`;   // a faint arrow beside the stem, pointing the way the mast would flip
  let vguide = "";   // chord, versine and radii: shown while the versine is scrubbed, hovered, or just typed
  {
    const k = Math.min(1, nv.h / VMAX), c = Math.abs(b - a), flat = !(nv.h > 0 && sag);
    const Rs = flat ? 0 : (c * c / 4 + sag * sag) / (2 * Math.abs(sag)), up = flat ? bowl() : 13 + sag - Math.sign(sag) * Rs < 13, cy = flat ? 0 : 13 + sag - Math.sign(sag) * Rs;
    const dirOf = x => flat ? [0, up ? -1 : 1] : (() => { const dx = mid - x, dy = cy - 13, L = Math.hypot(dx, dy); return [dx / L, dy / L]; })();   // unit vector toward the centre (straight up/down at 0 mm: parallel radii)
    const ray = x => { const [ux, uy] = dirOf(x); return `M${x} 13L${x + ux * 400} ${13 + uy * 400}`; };
    const Rm = flat ? Infinity : cur * cur / (8 * nv.h / 1000), Rt = "R = " + (flat ? "\u221e" : (Rm >= 10000 ? Math.round(Rm / 100) * 100 : Math.round(Rm)).toLocaleString("en-GB") + " m");
    const [ux, uy] = dirOf(lo), ey = up ? -13 - VTOP : -13 - VTOP + H, ly = (13 + ey) / 2, lx = lo + ux * (ly - 13) / uy;   // midway along the visible part of the left radius, toward the centre (up or down)
    const ang = Math.atan2(uy, ux) * 180 / Math.PI - (up ? 0 : 180), ldx = 4.6;   // text runs along the line, reading bottom to top, nudged to its inner side
    vguide = `<g class="vguide" pointer-events="none"><path d="${ray(a)}${ray(b)}" stroke="#a9b8c6" stroke-width=".7" stroke-dasharray="3 2.5"/>`
      + `<text transform="translate(${lx} ${ly}) rotate(${ang.toFixed(2)}) translate(0 ${ldx})" text-anchor="middle" dominant-baseline="middle" font-size="${7 / PX}" stroke="#f8fbfb" stroke-width="${2.4 / PX}" stroke-linejoin="round" paint-order="stroke" font-weight="600" fill="#8fa0b0" font-family="Inter,system-ui,sans-serif">${Rt}</text>`
      + `<path d="M${a} 13H${b}" stroke="${T}" stroke-opacity=".6" stroke-width=".7"/>`
      + (flat ? "" : `<path d="M${mid} 13V${13 + sag}" stroke="${T}" stroke-opacity="${(.35 + .65 * k).toFixed(2)}" stroke-width="${(.8 + 1.4 * k).toFixed(2)}" stroke-linecap="round"/>`
      + `<path d="M${mid - 2} 13H${mid + 2}M${mid - 2} ${13 + sag}H${mid + 2}" stroke="${T}" stroke-opacity="${(.35 + .65 * k).toFixed(2)}" stroke-width=".9" stroke-linecap="round"/>`) + `</g>`;
  }
  figSvg.innerHTML = `<svg viewBox="0 ${-13 - VTOP} ${VW} ${H}" width="100%" style="height:${H * PX}px;display:block" preserveAspectRatio="xMinYMin meet" aria-hidden="true">${line}${ext}${arr}${post(a, D, false, exDn, em ? 13 + (em.ss === "L" ? -1 : 1) * Math.min(14, (em.st || 0) / 500 * 14) : 13)}${tag(a, "Existing", G, exDn)}${exArr}${stArr}${flipT}<g class="gh"><title>Drag to set the span</title><circle cx="${b}" cy="${hy}" r="17" fill="transparent"/><circle class="gring" cx="${b}" cy="${hy}" r="15" fill="${T}" opacity=".09"/><g class="gpost">${grip}</g></g>${vguide}</svg>`;
  const up = bowl(), Htot = H;   // overlay: centred on the span, number sitting just above the track
  vsBox.style.left = (mid / VW * 100) + "%"; vsBox.style.top = ((-25 + sag - (up && nv.h > 0 ? 2 + 3 * Math.min(1, nv.h / 500) : 0) - (-13 - VTOP)) / Htot * 100) + "%";   // rides a fixed gap above the track at midspan: up as the span bows up, down as it bows down
  vsBox.classList.toggle("straight", !(nv.h > 0)); vsBox.classList.toggle("bowl", up); vsBox.classList.toggle("cap", !up);
  if (document.activeElement !== vsIn) vsIn.value = String(nv.h); fitIn(vsIn, 2);
  drawArcs();
  { const pre = vsBox.querySelector(".vrow .pre"), post = vsBox.querySelector(".vrow .post");   // "h_f = {n} mm" as a whole centred on the span, like "l_i = {n} m" (lines stay over the number)
    vsBox.style.marginLeft = ((pre.offsetWidth + 4) - (post.offsetWidth + 3)) / 2 + "px"; }   // number + "mm" together centred on the span (arc stays under the number)
  vsCap.style.left = (mid / VW * 100) + "%"; placeVsCap();
  { const edgeOf = (x, t, dn, sgn) => dn ? null : x + sgn * (t.length * 2.6 + 2);   // inner edge of a mast label that sits above the track (same row as VERSINE)
    const xa = a < b ? edgeOf(a, "Existing", exDn, 1) : edgeOf(a, "Existing", exDn, -1), xb = a < b ? edgeOf(b, "New mast", nwDn, -1) : edgeOf(b, "New mast", nwDn, 1);
    const L = Math.max(lo === a ? (xa ?? -1e9) : (xb ?? -1e9), -1e9), Rr = Math.min(hi === a ? (xa ?? 1e9) : (xb ?? 1e9), 1e9), cw = vsCap.offsetWidth * ku / 2 + 4;
    vsCap.style.visibility = (mid - cw > L && mid + cw < Rr) ? "" : "hidden"; }   // only when it clears the mast labels
  spCap.style.left = (mid / VW * 100) + "%"; spCap.style.top = (((inline ? DY : DY + 10) + 7 - (-13 - VTOP)) / H * 100) + "%";
  { const sub = dir > 0 ? "i+1" : "i−1", pre = stBox.querySelector(".pre"); if (pre.dataset.s !== sub) { pre.dataset.s = sub; pre.innerHTML = "<i>b</i><sub>" + sub + "</sub> ="; } }
  exBox.style.display = em ? "" : "none";
  if (em) { const exDn2 = em.ss === "R"; exVal.textContent = String(Math.round(em.st || 0)); exBox.style.left = ((a + odir * 19) / VW * 100) + "%";
    exBox.classList.toggle("lft", odir < 0); exBox.classList.toggle("dn", exDn2); exBox.style.top = (((exDn2 ? 29 : -1) - (-13 - VTOP)) / H * 100) + "%"; }
  const stDn = nv.ss === "R" && ssx > 0;   // label below the track when the stagger is below, unless it has gone to the left (where the dimension line runs)
  stBox.style.left = ((ssx > 0 ? Math.min(b + 25, VW - stBox.offsetWidth * ku - 1) : b - 25) / VW * 100) + "%"; stBox.classList.toggle("lft", ssx < 0); stBox.classList.toggle("dn", stDn);
  stBox.style.top = (((stDn ? 29 : -1) - (-13 - VTOP)) / H * 100) + "%";   // sits clear of the rails: bottom edge just above them, or top edge just below
  if (!stDn) {   // the stagger block shares the row above the track with h_f: if they meet (long spans), slide h_f and its caption away along the span
    const sw = stBox.offsetWidth * ku, sl = ssx > 0 ? Math.min(b + 25, VW - sw - 1) : b - 25 - sw, sr = sl + sw, vw2 = (vsBox.offsetWidth + vsBox.querySelector(".vrow .pre").offsetWidth + 4 + vsBox.querySelector(".vrow .post").offsetWidth + 3) * ku / 2;   // the whole "h_f = n mm"
    let vx = mid;
    if (mid + vw2 + 4 > sl && mid - vw2 - 4 < sr) vx = (sl + sr) / 2 > mid ? sl - 4 - vw2 : sr + 4 + vw2;
    vx = Math.max(lo + vw2 + 2, Math.min(hi - vw2 - 2, vx));
    if (vx !== mid) { vsBox.style.left = (vx / VW * 100) + "%"; vsCap.style.left = (vx / VW * 100) + "%"; vsCap.style.visibility = ""; placeVsCap(); }
  }
  dimBox.style.left = (mid / VW * 100) + "%"; dimBox.style.top = (((inline ? DY : DY + 10) - (-13 - VTOP)) / H * 100) + "%";
}
let fdrag = false;
new ResizeObserver(() => { const w = figSvg.clientWidth; if (w && w !== figSvg._w) { figSvg._w = w; drawSpanFig(); } }).observe(figSvg);
const svgX = e => { const svg = spanFig.querySelector("svg"), pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()).x; };
function fdMove(e) {
  const a = dir > 0 ? FA : VW - FA, w = Math.max(FW0 * FS, Math.min(wOf(FDRAG), dir > 0 ? svgX(e) - a : a - svgX(e)));   // dragging spans 20-80 m; typing, scrubbing and nudging reach 20-120 (the sketch's right end is 80 m; longer spans pin there)
  cur = Math.round(spOf(w)); ghost(); render();
}
let fdX = null, fdMoved = false;   // press on the handle: it only starts moving after 3 px, so a stray click does not nudge the span
spanFig.addEventListener("pointerdown", e => { if (e.button !== 0 || !e.target.closest(".gh")) return; e.preventDefault(); fdrag = true; fdX = e.clientX; fdMoved = false; spanFig.setPointerCapture(e.pointerId); });
spanFig.addEventListener("pointermove", e => { if (!fdrag) return; if (!fdMoved && Math.abs(e.clientX - fdX) < 3) return; if (!fdMoved) { fdMoved = true; spanFig.classList.add("dragging"); } fdMove(e); });
// clicking the teal span line flips the bend, like clicking the arc
// drag the teal span up/down to scrub the versine (signed on screen: up bows the track up); a plain click still flips the bend
let vd = null, vdDone = false;
spanFig.addEventListener("pointerdown", e => { if (e.button !== 0 || fdrag || !e.target.closest(".bendhit")) return; vd = { y: e.clientY, u: (bowl() ? -1 : 1) * nv.h, cv: nv.cv, on: false, id: e.pointerId }; });
spanFig.addEventListener("pointermove", e => {
  if (!vd) return; const dy = vd.y - e.clientY;
  if (!vd.on) { if (Math.abs(dy) < 4) return; vd.on = true; spanFig.setPointerCapture(vd.id); spanFig.classList.add("vdrag", "vscrub"); document.body.style.userSelect = "none"; }
  const u = Math.max(-VMAX, Math.min(VMAX, Math.round((vd.u + dy * 16) / 5) * 5));
  nv.h = Math.abs(u); nv.cv = u === 0 ? vd.cv : (u > 0) === (dir > 0) ? "R" : "L";   // u > 0: bows up (not a bowl)
  drawSpanFig(); drawArcs();
});
const vdEnd = () => { if (!vd) return; if (vd.on) { vdDone = true; spanFig.classList.remove("vdrag", "vscrub"); document.body.style.userSelect = ""; setTimeout(() => { vdDone = false; }, 0); } vd = null; };
spanFig.addEventListener("pointerup", vdEnd); spanFig.addEventListener("pointercancel", vdEnd);
spanFig.addEventListener("click", e => { if (vdDone) return; if (e.target.closest(".starr")) { nv.ss = nv.ss === "R" ? "L" : "R"; drawSpanFig(); return; } if (e.target.closest(".gflip")) { nv.side = nv.side === "R" ? "L" : "R"; drawSpanFig(); return; } if (!e.target.closest(".bendhit") || fdrag) return; nv.cv = nv.cv === "L" ? "R" : "L"; drawSpanFig(); });
const fdEnd = e => { if (!fdrag) return; fdrag = false; spanFig.classList.remove("dragging"); };
spanFig.addEventListener("pointerup", fdEnd); spanFig.addEventListener("pointercancel", fdEnd);
const ic = svg => h("span", { class: "ic", html: svg });
const icF = `<svg viewBox="0 0 16 10" width="16" height="10"><path d="M1 5H13M9.5 1.8L13 5L9.5 8.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const icB = `<svg viewBox="0 0 16 10" width="16" height="10"><path d="M15 5H3M6.5 1.8L3 5L6.5 8.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/* -------- start card (shown until the first mast exists) */
/* track code (prefix) and line name (suffix): empty until the user types them; the inputs only show a grey hint */
try { TK.prefix = (localStorage.getItem("tk31.code") || "").replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 2); TK.line().name = TK.cleanLine(localStorage.getItem("tk31.line")); } catch (e) {}
const SPH = "30.000";   // the start chainage hint, kept visible (grey) behind what has been typed
const startI = h("input", { class: "snum", name: "start-chainage", autocomplete: "off", spellcheck: "false", "aria-label": "Chainage of the first mast (e.g. " + SPH + ")" });
const sGhost = h("span", { class: "sghost", "aria-hidden": "true" });
const snWrap = h("span", { class: "snw" }, sGhost, startI);
function ghostHint() {   // typed text (invisible) + the rest of the hint, aligned on the decimal point
  const v = startI.value, esc = t => t.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const [hi, hf] = SPH.split("."), dot = v.indexOf(".");
  const rest = !/^[\d.,]*$/.test(v) ? "" : dot < 0 ? hi.slice(v.length) + "." + hf : hf.slice(v.length - dot - 1);
  sGhost.innerHTML = "<i>" + esc(v) + "</i>" + esc(rest);
  if (typeof fitIn === "function" && mirror) {   // size the field to typed text + hint, so the gaps either side stay the same
    const cs = getComputedStyle(startI); mirror.style.font = cs.font; mirror.style.letterSpacing = cs.letterSpacing;
    mirror.textContent = v + rest || SPH; startI.style.width = Math.ceil(mirror.getBoundingClientRect().width) + 2 + "px";
  }
}
startI.addEventListener("input", ghostHint);
/* starts filled with the hint as a real value; first click selects it so typing replaces it, and the grey hint then shows
   the digits still to come; left empty, it falls back to the hint value */
const setDefault = on => { if (on) startI.value = SPH; startI.classList.toggle("dflt", on); };   // the starter value shows grey until the user types
setDefault(true);
let sS = null;   // focus session on the start chainage: was it the grey starter, and has it been changed / accepted?
startI.addEventListener("input", () => { startI.classList.remove("dflt"); if (sS) sS.changed = true; });
startI.addEventListener("mousedown", e => { if (e.button === 0 && document.activeElement !== startI) { e.preventDefault(); startI.focus(); } });
startI.addEventListener("focus", () => { sS = { wasD: startI.classList.contains("dflt"), prev: startI.value, changed: false }; startI.classList.remove("dflt"); setTimeout(() => startI.select(), 0); });   // clicking takes up the starter value: black, selected
startI.addEventListener("blur", () => {   // empty, or a starter that was only clicked: back to the grey starter
  const S = sS; sS = null;
  if (!startI.value.trim() || (S && S.wasD && !S.changed && startI.value === SPH)) { setDefault(true); ghostHint(); }
});
let spIn = null;   // the start card's prefix input; made by mkKp() once that exists (see below)
const sbox = h("div", { class: "sbox" });
const startB = h("button", { class: "place", type: "button", onclick: () => start() }, "Place the first mast");
startB.addEventListener("keydown", e => { if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); sfSp && sfSp.focus(); } });   // Shift+Enter on the button: back to the line
const UPICO = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15.5V4.5M7.5 9L12 4.5 16.5 9"/><path d="M4.5 14.5v3.2a1.8 1.8 0 0 0 1.8 1.8h11.4a1.8 1.8 0 0 0 1.8-1.8v-3.2"/></svg>';
function dropZone() { return h("button", { type: "button", class: "dropzone", onclick: () => openDialog(), title: "Open a saved .ocs file (Ctrl+O)" }, h("span", { class: "dzico", html: UPICO }), h("span", { class: "dzt" }, h("b", null, "Open a saved track"), h("span", null, "Drag and drop a .ocs file here, or click to browse"))); }
const startCard = h("div", { class: "start" }, h("div", { class: "lab" }, "Where does the line start?"), sbox, startB, h("div", { class: "fb", style: "font-size:12.5px;color:var(--muted)" }, "Chainage of the first mast. After that, every mast is placed relative to the last one — pick a span and place."), h("hr", { class: "dv sdv" }), dropZone());
function start() { const c = parseCh(startI.value); if (!isFinite(c)) return TK.toast("Enter a chainage, e.g. 30.000"); const id = TK.add(c); if (id) { TK.select(id); setDefault(true); startCodes(true); ghostHint(); if (TK.view) { TK.view.follow = true; TK.view.frame(450, true); } } }   // every first mast (also after Clear) starts from the default angle
startI.addEventListener("keydown", e => {
  if (e.key === "Enter") { e.preventDefault(); if (sS) sS.changed = true; startI.blur(); (e.shiftKey ? spIn : nextFrom(startI)).focus(); }   // start card runs K -> chainage -> line -> button on Enter; Shift+Enter steps back
  else if (e.key === "Escape") { const S = sS; if (S) { if (S.wasD) setDefault(true); else startI.value = S.prev; sS = null; ghostHint(); } startI.blur(); }
});

/* -------- build card */
const numPart = c => TK.chNum(c);   // prefix and line name are edited separately; the number field is just the number
const mkKp = () => h("input", { class: "kpin", type: "text", name: "track-code", autocomplete: "off", spellcheck: "false", maxlength: 2, placeholder: "K", "aria-label": "Track chainage prefix", title: "Track code, shown before every chainage (applies to the whole track; max 2 letters)" });
const mkSf = () => h("input", { class: "sfin", type: "text", name: "line-name", autocomplete: "off", spellcheck: "false", maxlength: 6, placeholder: "UL2", "aria-label": "Line name", title: "Line name, shown after every chainage (e.g. UL2; letters, digits and -, max 6)" });
/* after the first mast, the track code and line name are edited in the panel header: "Track name · K · UL2" */
const hdK = mkKp(), hdL = mkSf(); hdK.classList.add("hd"); hdL.classList.add("hd");
{ const brand = document.querySelector(".phead .brand"); if (brand) brand.append(h("span", { class: "hcodes" }, h("span", { class: "hdot", "aria-hidden": "true" }, "·"), hdK, h("span", { class: "hdot", "aria-hidden": "true" }, "·"), hdL)); }
const sep = () => h("span", { class: "csep", "aria-hidden": "true" }, "|");   // light divider between prefix | chainage | line
const chWrap = (el, ro) => h("div", { class: "chf" + (ro ? " ro" : "") }, el, h("span", { class: "kmu", "aria-hidden": "true" }, "km"));   // number + km; the full "K … UL2" label is on the Place button
const chField = (cls, label) => h("input", { class: "k kin " + cls, type: "text", name: "chainage-" + cls, autocomplete: "off", spellcheck: "false", "aria-label": label, title: "Click to type a chainage" });
/* size the chainage inputs from their text (plus a little slack): the negative letter-spacing otherwise lets the last glyph overhang the box and get clipped */
const mirror = h("span", { "aria-hidden": "true", style: "position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre" }); document.body.append(mirror);
function fitIn(el, slack) {
  const cs = getComputedStyle(el); mirror.style.font = cs.font; mirror.style.letterSpacing = cs.letterSpacing;
  mirror.textContent = el.value || el.placeholder || "0"; el.style.width = Math.ceil(mirror.getBoundingClientRect().width) + (slack == null ? 2 : slack) + "px";
}
const kEl = chField("new", "Chainage of the new mast"), refEl = chField("ref", "Chainage of the existing reference mast");
/* borderless click-to-edit value: first click selects all, drag sideways scrubs (ew-resize), Enter/Esc blur */
function liveScrub(el, o) {
  let d = null;
  el.addEventListener("mousedown", e => { if (e.button === 0 && document.activeElement !== el) e.preventDefault(); });   // first click: no caret, we select all instead
  el.addEventListener("pointerdown", e => { if (e.button !== 0 || document.activeElement === el) return; d = { x: e.clientX, v: o.base(), on: false }; });
  window.addEventListener("pointermove", e => {
    if (!d) return; const dx = e.clientX - d.x;
    if (!d.on && Math.abs(dx) > 3) { d.on = true; if (o.start) o.start(); el.classList.add("drag"); document.body.style.userSelect = "none"; el.focus(); }
    if (!d.on) return;
    const [lo, hi] = o.range(), v = Math.min(hi, Math.max(lo, Math.round(d.v + Math.round(dx / (o.px || 3)) * (o.step || 1))));
    o.apply(v); el.select();
  });
  window.addEventListener("pointerup", () => {
    if (!d) return; const on = d.on; d = null;
    if (on) { el.classList.remove("drag"); document.body.style.userSelect = ""; if (o.end) o.end(); }
    el.focus(); el.select();
  });
  el.addEventListener("blur", () => { try { el.setSelectionRange(0, 0); } catch (e) {} });
}
[kEl].forEach(el => {
  el.addEventListener("focus", () => setTimeout(() => el.select(), 0));
  el.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); el.blur(); placeB.focus(); } else if (e.key === "Escape") { el.dataset.rev = "1"; el.blur(); } });   // Enter registers; one more Enter places
});
refEl.readOnly = true; refEl.tabIndex = -1; refEl.title = "The mast the new one is measured from"; refEl.setAttribute("aria-readonly", "true");
kEl.addEventListener("input", () => fitIn(kEl));
kEl.addEventListener("blur", () => {
  const rev = kEl.dataset.rev; delete kEl.dataset.rev;
  const c = TK.parseCh(kEl.value), e = edge();
  if (!rev && e && isFinite(c)) {
    let sp = Math.round((dir > 0 ? c - e.ch : e.ch - c));
    if (sp < 20 || sp > 120) { TK.toast("Span limited to 20–120 m from " + TK.fmtCh(e.ch)); sp = Math.max(20, Math.min(120, sp)); }
    cur = sp;
  } else if (!rev && kEl.value.trim()) TK.toast("Enter a chainage, e.g. 30.363");
  ghost(); render();
});
const spanIn = h("input", { type: "text", name: "track-span", autocomplete: "off", inputmode: "decimal", spellcheck: "false", "aria-label": "Track span in metres", title: "Drag sideways to scrub, or click to type" });
const spanN = h("label", { class: "sv" }, spanIn, h("span", { class: "u" }, "m"));
spanN.input = spanIn; spanN.set = v => { if (document.activeElement !== spanIn) spanIn.value = String(+(+v).toFixed(3)); if (typeof fitIn === "function") fitIn(spanIn, 2); };
spanIn.addEventListener("input", () => fitIn(spanIn, 2));
liveScrub(spanIn, { base: () => cur, range: () => [20, 120], apply: v => { cur = v; spanIn.value = String(v); ghost(); render(); } });
/* the start chainage scrubs too (10 m per 3 px), from whatever it holds; dragging takes up the starter like a click does */
liveScrub(startI, { base: () => { const v = parseCh(startI.value); return isFinite(v) ? v : parseCh(SPH); }, range: () => [0, 9999999], step: 10,
  apply: v => { startI.classList.remove("dflt"); if (sS) sS.changed = true; startI.value = TK.chNum(v); ghostHint(); } });
/* versine: click selects, drag scrubs (5 mm per 3 px), Enter registers and moves to the Place button */
const VMAX = 500;   // hard cap on versine (mm)
const setV = v => { if (v > VMAX) TK.toast("Versine limited to " + VMAX + " mm"); nv.h = Math.max(0, Math.min(VMAX, Math.round(v))); drawSpanFig(); };
// scrub is signed relative to the side at drag start: dragging left past 0 flips the bend to the other side and grows again
let scrubCv = "L";
liveScrub(vsIn, { start: () => spanFig.classList.add("vscrub"), end: () => spanFig.classList.remove("vscrub"), base: () => { scrubCv = nv.cv; return nv.h; }, range: () => [-VMAX, VMAX], step: 5,
  apply: v => { nv.cv = v >= 0 ? scrubCv : (scrubCv === "L" ? "R" : "L"); nv.h = Math.min(VMAX, Math.abs(v)); drawSpanFig(); vsIn.value = String(nv.h); fitIn(vsIn, 2); drawArcs(); } });
vsIn.addEventListener("focus", () => setTimeout(() => { if (document.activeElement === vsIn) vsIn.select(); }, 0));
// live preview while typing: draw the arc (and the bent span) for the typed value without committing it; Enter/blur commits, Esc reverts
// typed sign is absolute, as seen in the sketch: negative = arc below the number (⌣), positive = arc above (⌢).
// Only applies when something was typed in this edit, so Enter on an untouched or scrubbed value keeps the side.
let vsTyped = false;
const cvFor = neg => (neg === (dir > 0)) ? "L" : "R";   // bowl() is true for (cv L) when running forward
const isNeg = t => t < 0 || Object.is(t, -0);
const previewV = () => { const t = parseFloat(vsIn.value), keep = nv.h, kc = nv.cv; if (isFinite(t)) { nv.h = Math.min(VMAX, Math.round(Math.abs(t))); nv.cv = cvFor(isNeg(t)); } tweenNext = true; drawSpanFig(); nv.h = keep; nv.cv = kc; };
vsIn.addEventListener("input", () => { { const neg = /^\s*[-−]/.test(vsIn.value); vsIn.value = (neg ? "-" : "") + vsIn.value.replace(/[^\d]/g, "").slice(0, 3); } fitIn(vsIn, 2); vsTyped = true; previewV(); });
let vflashT = 0;   // a typed versine shows the guide for 2 s
vsIn.addEventListener("change", () => { const v = parseFloat(vsIn.value); tweenNext = true; if (vsTyped) { spanFig.classList.add("vflash"); clearTimeout(vflashT); vflashT = setTimeout(() => spanFig.classList.remove("vflash"), 2000); } if (isFinite(v) && vsTyped) nv.cv = cvFor(isNeg(v)); vsTyped = false; setV(isFinite(v) ? Math.abs(v) : nv.h); vsIn.value = String(nv.h); fitIn(vsIn, 2); });
vsIn.addEventListener("focus", () => { vsTyped = false; });   // typed value: tween the arc
vsIn.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); vsIn.dispatchEvent(new Event("change")); vsIn.blur(); placeB.focus(); } else if (e.key === "Escape") { vsTyped = false; vsIn.value = String(nv.h); tweenNext = true; drawSpanFig(); vsIn.blur(); } });
/* span label on the dimension line: same behaviour as the span value above */
let scrubSs = "R";   // like the versine: the scrub is signed from the side at drag start, so dragging left past 0 flips the stagger to the other side
liveScrub(stIn, { base: () => { scrubSs = nv.ss; return nv.st; }, range: () => [-500, 500], step: 5, apply: v => { nv.ss = v >= 0 ? scrubSs : (scrubSs === "L" ? "R" : "L"); v = Math.abs(v); nv.st = v; stIn.value = String(v); fitIn(stIn, 2); drawSpanFig(); } });   // the arrow and handle follow the scrub
let stPrev = 0;   // the committed stagger while typing (Esc goes back to it)
stIn.addEventListener("focus", () => { stPrev = nv.st; setTimeout(() => { if (document.activeElement === stIn) stIn.select(); }, 0); });
stIn.addEventListener("input", () => { stIn.value = stIn.value.replace(/\D/g, "").slice(0, 3); fitIn(stIn, 2); const v = parseFloat(stIn.value); nv.st = isFinite(v) ? Math.max(0, Math.min(500, Math.round(v))) : stPrev; drawSpanFig(); });   // live preview while typing
stIn.addEventListener("change", () => { const v = parseFloat(stIn.value); if (isFinite(v) && v > 500) TK.toast("Stagger limited to 500 mm"); nv.st = isFinite(v) ? Math.max(0, Math.min(500, Math.round(v))) : nv.st; drawSpanFig(); });
stIn.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); stIn.dispatchEvent(new Event("change")); stIn.blur(); placeB.focus(); } else if (e.key === "Escape") { nv.st = stPrev; stIn.value = String(nv.st); drawSpanFig(); stIn.blur(); } });
liveScrub(dimIn, { base: () => cur, range: () => [20, 120], apply: v => { cur = v; dimIn.value = String(v); ghost(); render(); } });
dimIn.addEventListener("focus", () => setTimeout(() => { if (document.activeElement === dimIn) dimIn.select(); }, 0));
dimIn.addEventListener("input", () => { dimIn.value = dimIn.value.replace(/[^\d.]/g, "").slice(0, 5); fitIn(dimIn, 2); });
dimIn.addEventListener("change", () => { const v = parseFloat(dimIn.value); cur = isFinite(v) ? Math.max(20, Math.min(120, Math.round(v))) : cur; ghost(); render(); });
dimIn.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); dimIn.dispatchEvent(new Event("change")); dimIn.blur(); placeB.focus(); } else if (e.key === "Escape") { dimIn.value = fm(cur); dimIn.blur(); } });
liveScrub(kEl, { base: () => { const e = edge(); return e ? e.ch + dir * cur : 0; },
  range: () => { const e = edge(), c = e ? e.ch : 0; return dir > 0 ? [c + 20, c + 120] : [c - 120, c - 20]; },
  apply: v => { const e = edge(); if (!e) return; cur = Math.round(dir > 0 ? v - e.ch : e.ch - v); ghost(); render(); kEl.value = numPart(nextCh()); fitIn(kEl); } });
spanIn.addEventListener("focus", () => setTimeout(() => spanIn.select(), 0));
spanIn.addEventListener("change", () => { const v = parseFloat(spanIn.value); cur = isFinite(v) ? Math.max(20, Math.min(120, Math.round(v))) : cur; ghost(); render(); });
spanN.set(cur);
const placeB = h("button", { class: "place", type: "button", onclick: () => place() }, "Place new mast");
const icSwap = `<svg viewBox="0 0 20 16" width="20" height="16" aria-hidden="true"><path d="M2.5 4.5H16.5M13.2 1.3L16.5 4.5L13.2 7.7M17.5 11.5H3.5M6.8 8.3L3.5 11.5L6.8 14.7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const flip = h("button", { class: "flip", type: "button", onclick: () => { dir = -dir; ghost(); render(); } }, ic(icSwap));
const refLab = h("div", { class: "lab" }, "Existing mast");
ghostHint(); spIn = mkKp(); spIn.classList.add("sp"); const sfSp = mkSf(); { const part = (cap, ...kids) => h("span", { class: "spart" }, ...kids, h("span", { class: "scap", "aria-hidden": "true" }, cap));   // tiny caption under each part, shown while the box is in use
  sbox.append(part("Track", spIn), sep(), part("Chainage", snWrap, h("span", { class: "sunit", "aria-hidden": "true" }, "km")), sep(), part("Line", sfSp)); }
sbox.addEventListener("mousedown", e => { if (e.target === sbox) { e.preventDefault(); startI.focus(); } });   // clicking the box's padding goes to the number
/* linked code inputs: every copy edits the one value; focusing one gives the others the same selected look */
function linkCodes(list, o) {
  list.forEach(me => {
    const peers = list.filter(x => x !== me);
    me.addEventListener("mousedown", e => { if (e.button === 0 && document.activeElement !== me) { e.preventDefault(); me.focus(); } });
    me.addEventListener("focus", () => {   // clicking an empty code takes up its grey starter (K, UL2) as the value: it turns black, selected, ready to overtype
      me._s = { took: !me.value, wasD: me.classList.contains("dflt"), changed: false, acc: false };   // left unchanged, it goes back to grey on blur
      if (!me.value) { me.value = me.placeholder; peers.forEach(x => x.value = me.value); list.forEach(x => fitIn(x, 2)); }
      peers.forEach(x => x.classList.add("mirror")); setTimeout(() => me.select(), 0);
    });
    me.addEventListener("input", () => { if (me._s) me._s.changed = true; me.value = o.clean(me.value); peers.forEach(x => x.value = me.value); list.forEach(x => fitIn(x, 2)); });
    me.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); if (me._s) me._s.acc = true; const to = e.shiftKey ? o.prev && o.prev(me) : o.next && o.next(me); me.blur(); if (to) to.focus(); } else if (e.key === "Escape") { me.dataset.rev = "1"; me.blur(); } });   // Enter: next field, Shift+Enter: previous
    me.addEventListener("blur", () => {
      peers.forEach(x => x.classList.remove("mirror")); const S = me._s || {}; me._s = null;
      const untouched = !S.changed && !S.acc, rev = me.dataset.rev || (untouched && S.took); delete me.dataset.rev;   // a starter that was only clicked is not a choice
      if (!rev && o.set(me.value)) { try { localStorage.setItem(o.key, o.get()); } catch (e) {} }
      list.forEach(x => { x.value = o.get(); fitIn(x, 2); });
      if (S.wasD && (untouched || rev)) me.classList.add("dflt");   // a remembered starter that was only looked at stays grey
      render();
    });
  });
}
/* Enter walks K -> chainage -> line -> button, but only stops at fields still on their starter; ones already set are skipped */
const isStarter = el => el === startI ? startI.classList.contains("dflt") : (!el.value || el.classList.contains("dflt"));
const nextFrom = el => { const seq = [spIn, startI, sfSp]; for (const x of seq.slice(seq.indexOf(el) + 1)) if (isStarter(x)) return x; return startB; };
const KPS = [hdK, spIn], SFS = [hdL, sfSp], CODES = KPS.concat(SFS);
linkCodes(KPS, { clean: v => v.replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 2), set: v => TK.setPrefix(v), get: () => TK.prefix, key: "tk31.code", next: me => me === spIn ? nextFrom(spIn) : null });
linkCodes(SFS, { clean: v => TK.cleanLine(v), set: v => TK.setLineName(v), get: () => TK.line().name, key: "tk31.line", next: me => me === sfSp ? startB : null, prev: me => me === sfSp ? startI : null });
CODES.forEach(x => { x.value = x.classList.contains("sfin") ? TK.line().name : TK.prefix; });
/* start card: a code remembered from last time is still a starter, so it shows grey (but is used) until clicked, like 30.000 */
const startCodes = on => [spIn, sfSp].forEach(x => x.classList.toggle("dflt", on));
startCodes(true); [spIn, sfSp].forEach(x => x.addEventListener("focus", () => x.classList.remove("dflt")));
const buildCard = h("div", { class: "nextc" },
  h("div", { class: "nhead" },
    h("div", { class: "ncol l" }, refLab, chWrap(refEl, true)),
    h("div", { class: "ncol c" }, h("div", { class: "lab" }, "Track span"), spanN),
    h("div", { class: "ncol r" }, h("div", { class: "lab" }, "Add new mast at"), chWrap(kEl))),
  h("div", { class: "lab figlab" }, "Span geometry"), spanFig, h("div", { class: "actrow" }, placeB, flip));   // the sketch's name, in the same caps as the header labels
/* -------- mast table: each row = a mast + the span that follows it */
const SV = (inner, extra) => `<svg viewBox="0 0 22 16" width="22" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">${inner}${extra || ""}</svg>`;
const TRK = '<path d="M1 8H21" stroke-width="1.2" opacity=".35"/>';
const I = {
  mastL: SV('<path d="M8.5 15H19.5" stroke-width="1.1" opacity=".4"/><path d="M11 13.4V15M17 13.4V15" stroke-width="1.3" opacity=".6"/><path d="M3 15.2V1.8"/><path d="M3 3H14M3 7.6L14 3.6M8.5 3V5.6" stroke-width="1.05" stroke-linejoin="round"/><circle cx="14" cy="4.4" r="1" fill="currentColor" stroke="none"/>'), mastR: SV('<path d="M13.5 15H2.5" stroke-width="1.1" opacity=".4"/><path d="M11 13.4V15M5 13.4V15" stroke-width="1.3" opacity=".6"/><path d="M19 15.2V1.8"/><path d="M19 3H8M19 7.6L8 3.6M13.5 3V5.6" stroke-width="1.05" stroke-linejoin="round"/><circle cx="8" cy="4.4" r="1" fill="currentColor" stroke="none"/>'),   // looking down the track: mast at the side, cantilever triangle reaching over the track centre
  wireL: SV(TRK + '<path d="M11 8V4.6"/><circle cx="11" cy="3.2" r="1.9" fill="currentColor" stroke="none"/>'),
  wireR: SV(TRK + '<path d="M11 8V11.4"/><circle cx="11" cy="12.8" r="1.9" fill="currentColor" stroke="none"/>'),
  bend0: SV('<path d="M2 8H20"/>'), bendL: SV('<path d="M2 12.5C9 12.5 14 9.5 20 3.5"/>'), bendR: SV('<path d="M2 3.5C9 3.5 14 6.5 20 12.5"/>')
};
const OPT = {
  side: [{ v: "L", t: "Left", svg: I.mastL }, { v: "R", t: "Right", svg: I.mastR }],
  ss: [{ v: "L", t: "Left", svg: I.wireL }, { v: "R", t: "Right", svg: I.wireR }],
  cv: [{ v: 0, t: "Straight", svg: I.bend0 }, { v: "L", t: "Left", svg: I.bendL }, { v: "R", t: "Right", svg: I.bendR }]
};
const TIP = { side: "Mast on the", ss: "Wire on the", cv: "Track curves" };
let menuEl = null;
const closeMenu = () => { if (menuEl) { menuEl.remove(); menuEl = null; } };
document.addEventListener("pointerdown", e => { if (menuEl && !menuEl.contains(e.target) && !e.target.closest(".ibtn")) closeMenu(); }, true);
document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
function openMenu(btn, key, val, pick) {
  closeMenu();
  menuEl = h("div", { class: "imenu", role: "menu" }, h("div", { class: "imt" }, TIP[key]),
    h("div", { class: "imr" }, ...OPT[key].map(o => h("button", { type: "button", class: "im" + (o.v === val ? " on" : ""), onclick: e => { e.stopPropagation(); closeMenu(); pick(o.v); } }, ic(o.svg), h("span", null, o.t)))));
  document.body.append(menuEl);
  const r = btn.getBoundingClientRect(), w = menuEl.offsetWidth;
  menuEl.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + "px";
  menuEl.style.top = (r.bottom + 4) + "px";
}
const numOr = (t, lo, hi) => { const v = parseFloat(String(t).replace(/[^\d.\-]/g, "")); return isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : null; };
/* two linked tabs: Masts | Spans (span k = the span after mast k) */
const SC = { st: { min: 0, max: 600, step: 10, px: 3 }, h: { min: 0, max: 500, step: 5, px: 3 } };   // numeric cells: drag sideways to scrub
let sd = null;
const scrubTarget = e => { const t = e.target && e.target.closest ? e.target.closest(".ev[data-scrub]") : null; return t && t.contentEditable !== "false" ? t : null; };
document.addEventListener("mousedown", e => { const ev = scrubTarget(e); if (ev && e.button === 0 && document.activeElement !== ev) e.preventDefault(); }, true);
document.addEventListener("pointerdown", e => {
  const ev = scrubTarget(e); if (!ev || e.button !== 0 || document.activeElement === ev) return;
  const m = TK.byId(+ev.dataset.id), col = ev.dataset.col; if (!m) return;
  sd = { ev, id: m.id, col, x: e.clientX, v: +m[col] || 0, on: false };
});
document.addEventListener("pointermove", e => {
  if (!sd) return; const dx = e.clientX - sd.x, o = SC[sd.col];
  if (!sd.on && Math.abs(dx) > 3) { sd.on = true; sd.ev.classList.add("drag"); document.body.style.userSelect = "none"; }
  if (!sd.on) return;
  const v = Math.min(o.max, Math.max(o.min, Math.round((sd.v + Math.round(dx / o.px) * o.step) / o.step) * o.step)), m = TK.byId(sd.id); if (!m) return;
  if (sd.col === "st") TK.set(sd.id, { st: v }, "st"); else TK.set(sd.id, { h: v, cv: v > 0 ? (m.cv || "L") : 0 }, "h");
  sd.ev.textContent = String(v); const r = document.createRange(); r.selectNodeContents(sd.ev); const g = getSelection(); g.removeAllRanges(); g.addRange(r);
});
document.addEventListener("pointerup", () => {
  if (!sd) return; const { ev, on } = sd; sd = null;
  if (on) { ev.classList.remove("drag"); document.body.style.userSelect = ""; }
  ev.focus();   // a click or the end of a scrub leaves the value highlighted and ready to type over
});
function edCell(R, tr, col, cls, commit) {
  const ev = h("span", { class: "ev", contenteditable: "plaintext-only", spellcheck: "false", "data-col": col, "data-id": R.id });
  if (SC[col]) { ev.dataset.scrub = "1"; ev.title = "Drag sideways to scrub, or click to type"; }
  ev.addEventListener("focus", () => setTimeout(() => { const r = document.createRange(); r.selectNodeContents(ev); const g = getSelection(); g.removeAllRanges(); g.addRange(r); }, 0));
  ev.addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); ev.blur(); }
    else if (e.key === "Escape") { ev.dataset.rev = "1"; ev.blur(); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); const sib = e.key === "ArrowDown" ? tr.nextElementSibling : tr.previousElementSibling, t = sib && sib.querySelector(`.ev[data-col="${col}"]`);
      if (t && t.contentEditable !== "false") t.focus();
    }
  });
  ev.addEventListener("blur", () => {
    const rev = ev.dataset.rev; delete ev.dataset.rev; const m = TK.byId(R.id);
    if (!rev && m && commit(m, ev.textContent) === false) TK.toast("Not a valid value");
    R.upd();
  });
  R.evs[col] = ev;
  const td = h("td", { class: cls, onclick: e => { if (e.target === td) ev.focus(); } }, ev); return td;
}
function ibCell(R, key) {
  const b = h("button", { type: "button", class: "ibtn", "data-k": key });
  b.addEventListener("click", e => {
    e.stopPropagation(); const m = TK.byId(R.id); if (!m || b.disabled) return; if (st.sel !== R.id) TK.select(R.id);
    openMenu(b, key, key === "cv" ? (m.cv || 0) : m[key], v => { if (key === "cv") TK.set(R.id, { cv: v, h: v ? (m.h || 250) : 0 }); else TK.set(R.id, { [key]: v }); });
  });
  R.btns[key] = b; return h("td", { class: "ic1" }, b);
}
const newRow = id => { const R = { id, evs: {}, btns: {} }; R.tr = h("tr", { onclick: () => { if (st.sel !== id) TK.select(id); } }); R.nTd = h("td", { class: "n" }); return R; };
const putEv = (R, c, v) => { const e = R.evs[c]; if (document.activeElement !== e) e.textContent = v; };
function sideCell(R) {
  const b = h("button", { type: "button", class: "sbtn" });
  b.addEventListener("click", e => { e.stopPropagation(); const m = TK.byId(R.id); if (!m) return; if (st.sel !== R.id) TK.select(R.id); TK.set(R.id, { side: m.side === "R" ? "L" : "R" }); });
  R.btns.side = b; return h("td", { class: "ic1" }, b);
}
const icTrash = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 5.5h13M8 5.5V3.8c0-.4.3-.8.8-.8h2.4c.5 0 .8.4.8.8v1.7M5.2 5.5l.8 10.2c.1.7.6 1.3 1.4 1.3h5.2c.8 0 1.3-.6 1.4-1.3l.8-10.2M8.4 9v4.4M11.6 9v4.4"/></svg>`;
function delCell(R) {
  const b = h("button", { type: "button", class: "dbtn", title: "Delete this mast (Ctrl+Z to undo)", "aria-label": "Delete mast", html: icTrash });
  b.addEventListener("click", e => { e.stopPropagation(); TK.remove(R.id); });
  return h("td", { class: "ic1" }, b);
}
function mkMastRow(id) {
  const R = newRow(id);
  R.tr.append(R.nTd,
    (() => { const td = edCell(R, R.tr, "ch", "c", (m, t) => TK.commitCh(id, t)); R.kp = h("span", { class: "kp" }, TK.prefix ? TK.prefix + " " : ""); td.prepend(R.kp); return td; })(),
    sideCell(R),
    edCell(R, R.tr, "st", "r", (m, t) => { const v = numOr(t, 0, 600); if (v == null) return false; TK.set(id, { st: v }, "st"); }),
    delCell(R));
  R.upd = () => {
    const k = TK.idx(id), m = TK.byId(id); if (!m) return;
    R.nTd.textContent = k + 1; R.kp.textContent = TK.prefix ? TK.prefix + " " : ""; putEv(R, "ch", numPart(m.ch)); putEv(R, "st", String(m.st || 0));
    R.btns.side.innerHTML = (m.side === "R" ? I.mastR : I.mastL) + "<span>" + (m.side === "R" ? "Right" : "Left") + "</span>"; R.btns.side.title = "Mast on the " + (m.side === "R" ? "right" : "left") + " of the track — click to switch";
    R.tr.classList.toggle("on", m.id === st.sel);
  };
  return R;
}
function mkSpanRow(id) {
  const R = newRow(id); R.fromTo = h("td", { class: "ft" }); R.arc = h("td", { class: "r" });
  R.tr.append(R.nTd, R.fromTo, R.arc, ibCell(R, "cv"),
    edCell(R, R.tr, "h", "r", (m, t) => { const v = numOr(t, 0, 500); if (v == null) return false; TK.set(id, { h: v, cv: v > 0 ? (m.cv || "L") : 0 }, "h"); }));
  R.upd = () => {
    const k = TK.idx(id), m = TK.byId(id), n = st.masts[k + 1]; if (!m || !n) return; const sp = TK.span(k);
    R.nTd.textContent = (k + 1) + "–" + (k + 2); R.fromTo.textContent = fmtCh(m.ch, { noLine: true }) + " → " + numPart(n.ch); R.arc.textContent = fm(sp.l) + " m";
    R.btns.cv.innerHTML = m.cv === "L" ? I.bendL : m.cv === "R" ? I.bendR : I.bend0; R.btns.cv.title = "Track curves: " + (m.cv === "L" ? "left" : m.cv === "R" ? "right" : "straight");
    putEv(R, "h", m.cv ? String(m.h || 0) : "—"); R.evs.h.contentEditable = m.cv ? "plaintext-only" : "false"; R.evs.h.parentNode.classList.toggle("off", !m.cv);
    R.tr.classList.toggle("on", m.id === st.sel); R.tr.classList.toggle("pre", !!n && n.id === st.sel);
  };
  return R;
}
const TABI = {
  m: '<svg viewBox="0 0 30 22" width="27" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2.5V19.5" stroke-width="3"/><path d="M5 5H24"/><path d="M7.5 3.3V6.7M9.5 3.3V6.7M11.5 3.3V6.7" stroke-width="1.2"/><path d="M5 17.5L23 5.6" stroke-width="1.9"/><path d="M13 12.2L27 13.3M23 5.6L27 13.3" stroke-width="1.2"/><path d="M23 1.5V20.5" stroke-width="1.2" stroke-dasharray="1.7 2.1" opacity=".8"/><circle cx="23" cy="12.9" r="1.6" fill="currentColor" stroke="none"/></svg>',
  s: '<svg viewBox="0 0 30 22" width="27" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 14.9 Q15 10.9 28 14.9M2 20.1 Q15 16.1 28 20.1"/><path d="M3.1 13.1L5.1 20.7M7.6 12.2L8.9 19.9M12.2 11.7L12.6 19.5M16.7 11.6L16.4 19.4M21.2 12.0L20.2 19.8M25.8 12.9L24.0 20.5" stroke-width="1.1" opacity=".6"/><path d="M2 9 Q6.9 7.5 11.9 7.1 M18.1 7.1 Q23.1 7.5 28 9" stroke-width="1.2"/><path d="M15.7 3.4L14.4 8.6" stroke-width="1.5"/><path d="M4.2 6.7L2.0 9.0L5.1 9.6M24.9 9.6L28.0 9.0L25.8 6.7"/><path d="M2 10.8V14.6M28 10.8V14.6" stroke-width="1" opacity=".7"/></svg>'
};
const th = (t, u, cls) => h("th", { class: cls || "" }, t, u ? h("small", null, " " + u) : null);
const mBody = h("tbody"), sBody = h("tbody"); let mRows = [], sRows = [], rowsKey = "", tab = "m";
const mTab = h("button", { type: "button", class: "tabb on", onclick: () => setTab("m") }), sTab = h("button", { type: "button", class: "tabb", onclick: () => setTab("s") });
const mPane = h("div", { class: "tpane" }, h("table", { class: "mt" }, h("thead", null, h("tr", null, th("#"), th("Chainage"), th("Mast side"), th("Stagger", "mm", "r"), th(""))), mBody));
const sPane = h("div", { class: "tpane", hidden: true }, h("table", { class: "mt" }, h("thead", null, h("tr", null, th("Span"), th("Chainages"), th("Arc", "m", "r"), th("Curve"), th("Versine", "mm", "r"))), sBody));
const tbl = h("div", { class: "mtwrap tabs" }, h("div", { class: "tabbar", role: "tablist" }, mTab, sTab), mPane, sPane);
function setTab(t) { tab = t; mTab.classList.toggle("on", t === "m"); sTab.classList.toggle("on", t === "s"); mPane.hidden = t !== "m"; sPane.hidden = t !== "s"; closeMenu(); renderTable(); }
function renderTable() {
  const key = st.masts.map(m => m.id).join(",");
  if (key !== rowsKey) {
    rowsKey = key; closeMenu(); mBody.innerHTML = sBody.innerHTML = "";
    mRows = st.masts.map(m => mkMastRow(m.id)); mRows.forEach(r => mBody.append(r.tr));
    sRows = st.masts.slice(0, -1).map(m => mkSpanRow(m.id)); sRows.forEach(r => sBody.append(r.tr));
  }
  mRows.forEach(r => r.upd()); sRows.forEach(r => r.upd());
  mTab.innerHTML = TABI.m + "<span>OCS Masts</span><b>" + st.masts.length + "</b>"; sTab.innerHTML = TABI.s + "<span>Track Spans</span><b>" + sRows.length + "</b>";
  const on = (tab === "m" ? mBody : sBody).querySelector("tr.on"); if (on) on.scrollIntoView({ block: "nearest" });
}

const insp = TK.inspector();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { CODES.forEach(x => fitIn(x, 2)); fitIn(kEl); fitIn(refEl); ghostHint(); });
const build = h("div", { class: "build" },
  buildCard,
  h("hr", { class: "dv" }), tbl);
body.append(startCard, build);
foot.append(h("button", { class: "btn sm", onclick: () => TK.undo() }, "↶ Undo ", h("span", { class: "kbd" }, "⌫")), h("button", { class: "btn sm", onclick: () => TK.redo() }, "↷ Redo"), h("span", { class: "sp" }), h("button", { class: "btn sm ghost", onclick: () => TK.sample() }, "Load sample"), h("button", { class: "btn sm ghost", onclick: () => TK.clear() }, "Clear"));
/* -------- drag handle between the panel and the view: resizes the panel */
{ const app = document.querySelector(".app"), rz = h("div", { class: "rz", role: "separator", "aria-orientation": "vertical", tabindex: "0", title: "Drag to resize the panel · double-click to reset · arrow keys nudge" });
  $("#view").before(rz);
  const clampW = w => Math.round(Math.max(340, Math.min(760, window.innerWidth * 0.6, w)));
  const setW = w => { w = clampW(w); app.style.setProperty("--pw", w + "px"); try { localStorage.setItem("tk31.pw", w); } catch (_) {} };
  try { const w = +localStorage.getItem("tk31.pw"); if (w) app.style.setProperty("--pw", clampW(w) + "px"); } catch (_) {}
  let d = null;
  rz.addEventListener("pointerdown", e => { d = { x: e.clientX, w: document.querySelector(".panel").getBoundingClientRect().width }; rz.classList.add("on"); document.body.classList.add("rzing"); try { rz.setPointerCapture(e.pointerId); } catch (_) {} });
  rz.addEventListener("pointermove", e => { if (d) setW(d.w + e.clientX - d.x); });
  const end = () => { d = null; rz.classList.remove("on"); document.body.classList.remove("rzing"); };
  rz.addEventListener("pointerup", end); rz.addEventListener("pointercancel", end);
  rz.addEventListener("dblclick", () => setW(432));
  rz.addEventListener("keydown", e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); setW(document.querySelector(".panel").getBoundingClientRect().width + (e.key === "ArrowRight" ? 24 : -24)); } });
}
const view = TK.mount($("#view"), { onPick: id => id ? openPop(id) : closePop(), drag: true, noUnder: true, view: { yaw: 3.824, pitch: 0.405, dist: 52.671, along: 0.3133, off: 3.334, span: 55 }, hint: "<b>Place the first mast</b>Type where the line starts on the left. Then pick a span and place masts one after another — a ghost previews the next one." });
/* -------- mast window: click a mast in the 3D view to edit it. Opens top right; drag its header to move it, drag its right edge to resize,
   double-click the header to send it back to the top right. It remembers where you left it. */
const popX = h("button", { class: "mpx", type: "button", title: "Close (Esc)", "aria-label": "Close", onclick: () => closePop() }, "×");
const pop = h("div", { class: "mpop", role: "dialog", "aria-label": "Mast properties" }, popX, insp);
$("#view").append(pop);
let popId = null, popPos = null;   // popPos: { x, y } in the view's pixels; null = not placed yet (top right)
const POPM = 12;
function popApply() {
  const vR = $("#view").getBoundingClientRect(), w = pop.offsetWidth, ht = pop.offsetHeight;
  popPos.x = Math.max(POPM, Math.min(vR.width - w - POPM, popPos.x)); popPos.y = Math.max(POPM, Math.min(vR.height - Math.min(ht, 120) - POPM, popPos.y));
  pop.style.transform = "translate(" + Math.round(popPos.x) + "px," + Math.round(popPos.y) + "px)";
}
function popHome() { popPos = { x: $("#view").getBoundingClientRect().width - pop.offsetWidth - 16, y: 16 }; popApply(); }
function openPop(id) { popId = id; insp.refresh(); pop.classList.add("on"); if (!popPos) popHome(); else popApply(); }
function closePop() { popId = null; pop.classList.remove("on"); }
TK.on(() => { if (popId != null && (st.sel !== popId || !TK.byId(popId))) closePop(); });   // selection moved elsewhere, or the mast was deleted
document.addEventListener("keydown", e => { if (e.key === "Escape" && popId != null && !(e.target.closest && e.target.closest(".mpop input"))) closePop(); });
window.addEventListener("resize", () => { if (popId != null && popPos) popApply(); });
{ let d = null;
  pop.addEventListener("pointerdown", e => {
    const hd = e.target.closest && e.target.closest(".ttl"); if (!hd || e.button !== 0 || e.target.closest("button")) return;
    d = { x: e.clientX, y: e.clientY, px: popPos.x, py: popPos.y }; pop.classList.add("drag"); try { hd.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault();
  });
  pop.addEventListener("pointermove", e => { if (!d) return; popPos.x = d.px + e.clientX - d.x; popPos.y = d.py + e.clientY - d.y; popApply(); });
  const end = () => { d = null; pop.classList.remove("drag"); };
  pop.addEventListener("pointerup", end); pop.addEventListener("pointercancel", end);
  pop.addEventListener("dblclick", e => { if (e.target.closest && e.target.closest(".ttl") && !e.target.closest("button")) popHome(); });
}

/* -------- logic */
const edge = () => dir > 0 ? st.masts[st.masts.length - 1] : st.masts[0];
const nextCh = () => { const e = edge(); return e ? Math.round((e.ch + dir * cur) * 10) / 10 : null; };
function ghost() { const c = nextCh(); TK.setGhost(c != null && c >= 0 ? c : null, { side: nv.side, st: nv.st, ss: nv.ss }); }
function place() {
  if (!st.masts.length) return start();
  const e = edge(), c = Math.round((e.ch + dir * cur) * 10) / 10;
  if (c < 0) return TK.toast("That would pass " + fmtCh(0));
  if (TK.clash(c)) return TK.toast(fmtCh(c) + " is within 1 m of an existing mast");
  const sv = nv.h > 0 ? { cv: nv.cv, h: nv.h } : { cv: 0, h: 0 };   // the span's versine is stored on the mast it starts from (the span AFTER that mast)
  const m = TK.newMast(c, Object.assign({ side: nv.side, st: nv.st, ss: nv.ss }, dir < 0 ? sv : null));
  TK.edit(s => { s.masts.push(m); if (dir > 0) Object.assign(e, sv); });   // one undo step for the mast and its span
  TK.select(m.id);
}
function nudge(d) { cur = Math.max(20, Math.min(120, Math.round((cur + d) * 2) / 2)); spanN.set(cur); ghost(); render(); }
spanN.input.addEventListener("keydown", e => {
  if (e.key === "Enter") { e.preventDefault(); spanN.input.dispatchEvent(new Event("change")); spanN.input.blur(); placeB.focus(); }   // Enter registers the span; one more Enter places
  else if (e.key === "Escape") spanN.input.blur();
});
big_wheel();
function big_wheel() { spanN.addEventListener("wheel", e => { if (document.activeElement !== spanN.input) return; e.preventDefault(); nudge(e.deltaY < 0 ? 1 : -1); }, { passive: false }); }

window.addEventListener("keydown", e => {
  const t = e.target; if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
  if (t && t.tagName === "BUTTON" && (e.key === "Enter" || e.key === " ")) return;   // a focused button handles its own Enter/Space (no double placing)
  if (e.key === " " || e.key === "Enter") { e.preventDefault(); place(); }
  else if (e.key === "Backspace") { e.preventDefault(); TK.undo(); }
  else if (e.key === "ArrowUp" || e.key === "ArrowRight") { e.preventDefault(); nudge(1); }
  else if (e.key === "ArrowDown" || e.key === "ArrowLeft") { e.preventDefault(); nudge(-1); }
});

function render() {
  const has = st.masts.length > 0; startCard.style.display = has ? "none" : ""; build.style.display = has ? "" : "none";
  if (has) { const c = nextCh(), e = edge(), ok = c != null && c >= 0; if (document.activeElement !== kEl) kEl.value = ok ? numPart(c) : "—"; if (document.activeElement !== refEl) refEl.value = numPart(e.ch); placeB.textContent = "Place new mast at " + (ok ? fmtCh(c) : "—"); }
  if (!CODES.includes(document.activeElement)) { KPS.forEach(x => x.value = TK.prefix); SFS.forEach(x => x.value = TK.line().name); }
  CODES.forEach(x => fitIn(x, 2)); fitIn(kEl); fitIn(refEl); spanN.set(cur); drawSpanFig();
  flip.classList.toggle("on", dir < 0);
  flip.title = flip.ariaLabel = dir > 0 ? "Adding after the last mast — click to add before the first instead" : "Adding before the first mast — click to add after the last instead";
  
  renderTable();
  insp.refresh(); ghost();
}
/* -------- files: Open / Save / Save as. A .ocs file is plain JSON (see TK.serialize in tk.js).
   Chrome and Edge can open and save real files (File System Access API), so Save writes back to the same file.
   Other browsers fall back to a download for Save and a file chooser for Open. */
const FILE = { handle: null, name: "", saved: "" };   // handle: the file chosen in the browser's dialog; saved: what was last written/read
const hasFSA = typeof window.showSaveFilePicker === "function" && typeof window.showOpenFilePicker === "function";
const FILE_TYPES = [{ description: "OCS track alignment", accept: { "application/json": [".ocs"] } }];
const trackName = () => { const t = document.getElementById("tname"); return t ? t.value.trim() : ""; };
const docKey = () => JSON.stringify(TK.serialize({ name: trackName() }));
const isDirty = () => docKey() !== FILE.saved;
const baseName = () => (trackName().replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, " ").trim() || "track-alignment") + ".ocs";
const FICO = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" aria-hidden="true"><path d="M4 1.7h5.2L12.3 4.8V13.3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2.7a1 1 0 0 1 1-1z"/><path d="M9 1.9V5h3.1"/></svg>';
const fnEl = h("span", { class: "fname" }), fdEl = h("span", { class: "fstate" });
const saveB = h("button", { class: "btn sm pri", onclick: () => save(false) }, "Save");
const fileBar = h("div", { class: "filebar" }, h("span", { class: "fico", html: FICO }), fnEl, fdEl, h("span", { class: "sp" }),
  h("button", { class: "btn sm ghost", title: "Open a .ocs file (Ctrl+O)", onclick: () => openDialog() }, "Open"),
  h("button", { class: "btn sm ghost", title: "Save as a new file (Ctrl+Shift+S)", onclick: () => save(true) }, "Save as…"), saveB);
foot.before(fileBar);
function fileUI() {
  const has = st.masts.length > 0; fileBar.style.display = has ? "" : "none";
  const dirty = isDirty();
  fnEl.textContent = FILE.name || "Not saved yet"; fnEl.classList.toggle("none", !FILE.name); fnEl.title = FILE.name || "";
  fdEl.textContent = FILE.name ? (dirty ? "Unsaved changes" : "Saved") : ""; fdEl.classList.toggle("dirty", dirty && !!FILE.name);
  saveB.disabled = !!FILE.name && !dirty;   // saved and unchanged: nothing to save
  saveB.title = (hasFSA && FILE.handle ? "Save to " + FILE.name : hasFSA ? "Save… choose where (Ctrl+S)" : "Download a .ocs file (Ctrl+S)");
}
TK.on(() => fileUI()); fileUI();
{ const tn = document.getElementById("tname"); if (tn) tn.addEventListener("input", fileUI); }
async function save(asNew) {
  if (!st.masts.length) return TK.toast("Place a mast before saving");
  if (!asNew && FILE.name && !isDirty()) return TK.toast("No changes since the last save");
  const doc = TK.serialize({ name: trackName() }); doc.savedAt = new Date().toISOString();
  const text = TK.toFileText(doc);
  try {
    if (hasFSA) {
      let hnd = FILE.handle;
      if (!hnd || asNew) hnd = await window.showSaveFilePicker({ suggestedName: FILE.name || baseName(), types: FILE_TYPES });   // first call, no await before it: keeps the click's permission
      const w = await hnd.createWritable(); await w.write(text); await w.close();
      FILE.handle = hnd; FILE.name = hnd.name;
      TK.toast("Saved " + FILE.name);
    } else {
      const name = FILE.name || baseName(), url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
      const a = h("a", { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
      FILE.name = name; TK.toast("Downloaded " + name + " — this browser can't overwrite files; use Chrome or Edge for that");
    }
    FILE.saved = docKey(); fileUI();
  } catch (e) {
    if (e && e.name === "AbortError") return;   // the user cancelled the dialog
    TK.toast("Couldn't save: " + ((e && e.message) || e));
  }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TRAIN = '<svg viewBox="0 0 260 64" width="260" height="64" aria-hidden="true">'
  + '<g class="ldmast">' + [0, 1, 2, 3, 4].map(i => '<g transform="translate(' + (i * 78 + 20) + ' 0)"><rect x="-2.5" y="6" width="5" height="5" rx="1" fill="#8a9bab"/><path d="M0 11V29" stroke="#b3c0cc" stroke-width="1.2"/></g>').join("") + '</g>'
  + '<g class="ldsl">' + Array.from({ length: 34 }, (_, i) => '<rect x="' + (i * 9 - 9) + '" y="21" width="2.6" height="22" rx=".8" fill="#dbe3ea"/>').join("") + '</g>'
  + '<path d="M0 26.5H260M0 37.5H260" stroke="#9fb0c0" stroke-width="1.5"/>'
  + '<path d="M0 32H260" stroke="#7fa9c9" stroke-width=".8" stroke-dasharray="3 3" opacity=".8"/>'
  + '<g class="ldtr"><g transform="translate(53 32)">'
  +   '<rect x="0" y="-8" width="46" height="16" rx="3.5" fill="#12807f"/><rect x="4" y="-4.5" width="38" height="9" rx="2" fill="#1c9896"/>'
  +   '<rect x="49" y="-8" width="46" height="16" rx="3.5" fill="#12807f"/><rect x="53" y="-4.5" width="38" height="9" rx="2" fill="#1c9896"/>'
  +   '<path d="M64 0L72 -5L80 0L72 5Z" fill="none" stroke="#e3f3f2" stroke-width="1.2"/>'
  +   '<path d="M98 -8H140Q153 -8 155 0Q153 8 140 8H98Z" fill="#12807f"/><rect x="102" y="-4.5" width="33" height="9" rx="2" fill="#1c9896"/>'
  +   '<path d="M141 -6.2Q150 -5.8 151.6 0Q150 5.8 141 6.2Z" fill="#14222e" opacity=".85"/>'
  +   '<circle cx="152.6" cy="-4.4" r="1.2" fill="#ffd166"/><circle cx="152.6" cy="4.4" r="1.2" fill="#ffd166"/>'
  +   '<path d="M46 -3.5H49M46 3.5H49M95 -3.5H98M95 3.5H98" stroke="#0b5655" stroke-width="1.4"/>'
  + '</g></g></svg>';
const loader = (() => {
  const bar = h("i"), msg = h("div", { class: "ldm" }), sub = h("div", { class: "lds" });
  const el = h("div", { class: "loader", role: "status", "aria-live": "polite" }, h("div", { class: "ldc" }, h("div", { class: "ldt", html: TRAIN }), msg, h("div", { class: "ldb" }, bar), sub));
  document.body.append(el); let t0 = 0;
  const step = (p, t) => { bar.style.width = Math.round(p * 100) + "%"; sub.textContent = t; };
  return {
    show(name) { msg.textContent = "Opening " + name; if (!el.classList.contains("on")) { t0 = performance.now(); step(.06, "Reading the file…"); } el.classList.add("on"); },
    step, hide() { el.classList.remove("on"); },
    async done() { step(1, "Ready"); await sleep(Math.max(0, 700 - (performance.now() - t0)) + 200); el.classList.remove("on"); },   // stays long enough to be read, never flashes
  };
})();
async function openFile(file, handle) {
  loader.show(file.name); await sleep(40);   // let the panel paint before the work starts
  let text; try { text = await file.text(); } catch (e) { loader.hide(); return TK.toast("Couldn't read " + file.name); }
  loader.step(.35, "Checking the masts…"); await sleep(120);
  const chk = TK.loadFileText(text, true); if (!chk.ok) { loader.hide(); return TK.toast(file.name + " can't be opened: " + chk.error); }
  if (st.masts.length && isDirty()) { loader.hide(); if (!confirm("Open " + file.name + "?\n\nThe current track has changes that haven't been saved, and opening will replace it.")) return; loader.show(file.name); }
  loader.step(.7, "Laying " + chk.count + (chk.count === 1 ? " mast" : " masts") + "…"); await sleep(140);
  closePop();
  const r = TK.loadFileText(text); if (!r.ok) { loader.hide(); return TK.toast(file.name + " can't be opened: " + r.error); }
  FILE.handle = handle || null; FILE.name = file.name;
  const tn = document.getElementById("tname"); if (tn) { tn.value = r.name; tn.dispatchEvent(new Event("input")); }
  try { localStorage.setItem("tk31.code", TK.prefix); localStorage.setItem("tk31.line", TK.line().name); } catch (_) {}
  dir = 1; nv.h = 0; nv.st = 0;
  FILE.saved = docKey(); fileUI();
  if (TK.view) { TK.view.follow = true; TK.view.frame(450, true); }
  await loader.done();
  TK.toast("Opened " + file.name + " · " + r.count + (r.count === 1 ? " mast" : " masts"));
}
const fileIn = h("input", { type: "file", accept: ".ocs,application/json", style: "display:none", onchange: e => { const f = e.target.files[0]; e.target.value = ""; if (f) openFile(f, null); } });
document.body.append(fileIn);
async function openDialog() {
  if (!hasFSA) return fileIn.click();
  try { const [hnd] = await window.showOpenFilePicker({ types: FILE_TYPES, multiple: false }); openFile(await hnd.getFile(), hnd); }
  catch (e) { if (!(e && e.name === "AbortError")) TK.toast("Couldn't open: " + ((e && e.message) || e)); }
}
/* drag a file anywhere onto the page: the panel shows a drop target */
{ let depth = 0;
  const hasFiles = e => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files");
  const off = () => { depth = 0; document.body.classList.remove("dropping"); };
  window.addEventListener("dragenter", e => { if (!hasFiles(e)) return; e.preventDefault(); depth++; document.body.classList.add("dropping"); });
  window.addEventListener("dragover", e => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; });
  window.addEventListener("dragleave", e => { if (hasFiles(e) && --depth <= 0) off(); });
  window.addEventListener("drop", e => {
    if (!hasFiles(e)) return; e.preventDefault(); off();
    const f = e.dataTransfer.files[0], it = e.dataTransfer.items && e.dataTransfer.items[0];
    const hp = it && it.kind === "file" && it.getAsFileSystemHandle ? it.getAsFileSystemHandle() : null;   // read in the event: gives Save a handle to write back to
    if (!f) return;
    Promise.resolve(hp).then(x => x && x.kind === "file" ? x : null, () => null).then(hnd => openFile(f, hnd));
  });
}
document.addEventListener("keydown", e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return; const k = e.key.toLowerCase();
  if (k === "s") { e.preventDefault(); save(e.shiftKey); } else if (k === "o") { e.preventDefault(); openDialog(); }
});
window.addEventListener("beforeunload", e => { if (st.masts.length && isDirty()) { e.preventDefault(); e.returnValue = ""; } });
ready = true; TK.on(render); render();
if (/sample/.test(location.hash)) TK.sample(); else if (/seq/.test(location.hash)) { TK.add(30000); place(); cur = 30; place(); cur = 60; place(4); }
})();
