// ============================================================ v0.3 "Line definition" panel: filmstrip of cards OR chainage ruler (toggle), + the shared UI helpers.
// All left/right values are "facing increasing chainage" (convention A); magnitudes are always positive.
const UI = (() => {
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const sg = (x, d = 0) => (x > 0 && Math.abs(x) >= 0.5 * Math.pow(10, -d) ? "+" : "") + x.toFixed(d).replace("-", "−");
  const fmtR = R => !isFinite(R) ? "∞" : R >= 1e5 ? R.toExponential(1) : R.toFixed(R < 1000 ? 1 : 0);
  const fmtR2 = R => !isFinite(R) ? "∞" : R >= 1e5 ? R.toExponential(2) : R.toFixed(2);
  // two-button segmented control; val is +1 (first button) or -1 (second); fn gets +1 / -1
  function seg(names, val, fn, disabled) {
    const s = el("div", "seg mini" + (disabled ? " dis" : ""));
    [[names[0], 1], [names[1], -1]].forEach(([n, v]) => { const b = el("button", val === v ? "on" : "", n); b.type = "button"; if (disabled) b.disabled = true; b.onclick = e => { e.stopPropagation(); fn(v); }; s.appendChild(b); });
    return s;
  }
  // text/number box that commits on change; empty -> onCommit(null)
  function num(value, onCommit, o = {}) {
    const i = el("input", "ld-in" + (o.derived ? " derived" : "")); i.value = value; if (o.ph) i.placeholder = o.ph; if (o.disabled) i.disabled = true;
    i.addEventListener("focus", () => { i.select(); if (o.onFocus) o.onFocus(); });
    i.addEventListener("change", () => { const t = i.value.trim(), v = parseFloat(t); onCommit(t === "" ? null : isNaN(v) ? undefined : v); });
    i.addEventListener("keydown", e => { if (e.key === "Enter") i.blur(); });
    return i;
  }
  const parseLR = (t, keep) => /^\s*(l|\+|left)/i.test(t) ? 1 : /^\s*(r|-|−|right)/i.test(t) ? -1 : keep;
  return { el, sg, fmtR, fmtR2, seg, num, parseLR };
})();

Shell.ready(() => {
  const body = Shell.panel("Line definition", "all left / right = facing increasing chainage");
  body.innerHTML = `<div class="ld-nav-host"></div><div class="seg ld-view" id="ldView"><button data-v="f">Filmstrip</button><button data-v="r">Ruler</button></div>
    <div id="ldFilm"></div><div id="ldRuler" style="display:none"></div>
    <p class="ld-note" id="ldNote"></p>`;
  Shell.navBar(Shell.$q(".ld-nav-host", body));
  const film = Shell.$q("#ldFilm", body), ruler = Shell.$q("#ldRuler", body), note = Shell.$q("#ldNote", body);
  const NOTES = {
    f: "Click a card (or ◀ ▶ / ← →) to move the focus. Span l is the arc along the track axis (chainage difference unless typed); versine h in mm, with the side the track curves towards.",
    r: "Drag a tick to retype its chainage · click a span to focus it · drag the lens to move the focus. Span colour: purple = curves left, teal = curves right, grey = straight.",
  };
  let view = location.hash === "#ruler" || (location.hash !== "#film" && localStorage.getItem("ld-view") === "r") ? "r" : "f";
  function setView(v) {
    view = v; localStorage.setItem("ld-view", v);
    Shell.$q("#ldView", body).querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
    film.style.display = v === "f" ? "" : "none"; ruler.style.display = v === "r" ? "" : "none"; note.textContent = NOTES[v];
    renderAll();
  }
  Shell.$q("#ldView", body).onclick = e => { const b = e.target.closest("button"); if (b) setView(b.dataset.v); };
  const typing = host => host.contains(document.activeElement) && document.activeElement.tagName === "INPUT";

  // ---------------------------------------------------------------- A. filmstrip
  const strip = UI.el("div", "strip"); film.appendChild(strip);
  function renderFilm() {
    if (typing(strip)) return;
    const L = LD.state.focus.line, ms = LD.lineMasts(L), f = LD.focusMasts() || [], cur = f[1];
    strip.innerHTML = "";
    ms.forEach((m, k) => {
      const d = m.lines[L], sp = LD.span(m, L), c = UI.el("div", "mc" + (m === cur ? " cur" : f.includes(m) ? " near" : ""));
      const focus = () => LD.setFocus(L, k);
      c.innerHTML = `<h3><span>${m.label}</span><span>${LD.lines.map(l => `<span class="ld-chip${m.lines[l.id] ? " on" : ""}" data-l="${l.id}">${l.id}</span>`).join("")}</span></h3>`;
      const row = (lab, ...ctl) => { const r = UI.el("div", "f", `<span>${lab}</span>`); const w = UI.el("div", "fc"); ctl.forEach(x => w.appendChild(x)); r.appendChild(w); c.appendChild(r); };
      const sub = (t) => c.appendChild(UI.el("div", "fs", t));
      row("K (m)", UI.num(m._ch.toFixed(0), v => v != null && v !== undefined && LD.setCh(m, v), { onFocus: focus }));
      row("mast", UI.seg(["L", "R"], d.side, v => LD.setField(m, L, "side", v)));
      row("T_S (mm)", UI.num(d.T, v => v > 0 && LD.setField(m, L, "T", v), { onFocus: focus }));
      row("b (mm)", UI.num(d.b, v => v != null && v !== undefined && LD.setField(m, L, "b", Math.abs(v)), { onFocus: focus }), UI.seg(["L", "R"], d.bs, v => LD.setField(m, L, "bs", v)));
      sub(sp ? "span →" : "end of line");
      if (sp) {
        row("l (m)", UI.num(String(+sp.l.toFixed(2)), v => LD.setField(m, L, "lo", v === undefined ? d.lo : v), { ph: sp.l.toFixed(0), derived: sp.auto, onFocus: focus }));
        row("h (mm)", UI.num(d.h, v => v != null && v !== undefined && LD.setField(m, L, "h", Math.abs(v)), { onFocus: focus }), UI.seg(["L", "R"], d.h > 0 ? d.hd : 0, v => LD.setField(m, L, "hd", v), d.h <= 0));
        c.appendChild(UI.el("span", "gap", sp.h > 0 ? `R ${UI.fmtR(sp.Rexact)} m` : "straight"));
      }
      c.onclick = e => { if (!e.target.closest("input,button")) focus(); };
      c.querySelectorAll(".ld-chip").forEach(x => x.onclick = e => { e.stopPropagation(); LD.toggleLine(m, x.dataset.l); });
      strip.appendChild(c);
      if (k < ms.length - 1) { const b = UI.el("button", "ins", "+"); b.title = "Insert a support after " + m.label; b.onclick = () => LD.insertAfter(m, L); strip.appendChild(b); }
    });
    const cc = Shell.$q(".mc.cur", strip); if (cc) strip.scrollTo({ left: cc.offsetLeft - strip.clientWidth / 2 + cc.clientWidth / 2, behavior: "smooth" });
  }
  film.addEventListener("focusout", () => setTimeout(renderFilm, 0));

  // ---------------------------------------------------------------- B. chainage ruler
  ruler.innerHTML = `<div class="rl-wrap"><svg id="rl" height="124"></svg></div><div class="rl-form" id="rlf"></div>`;
  const svg = Shell.$q("#rl", ruler), form = Shell.$q("#rlf", ruler), NS = "http://www.w3.org/2000/svg", SC = 1.2, PAD = 30;
  const mk = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; };
  const cssv = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  let c0 = 0, drag = null;
  const X = ch => PAD + (ch - c0) * SC, CH = x => c0 + (x - PAD) / SC;
  function renderForm() {
    if (typing(form)) return;
    const L = LD.state.focus.line, f = LD.focusMasts(); form.innerHTML = ""; if (!f) return;
    const [a, m, n] = f, d = m.lines[L];
    const grp = t => form.appendChild(UI.el("div", "rlg", t));
    const fld = (lab, ...ctl) => { const l = UI.el("label", "", lab); ctl.forEach(x => l.appendChild(x)); form.appendChild(l); return l; };
    grp(`Support ${m.label}`);
    fld("Chainage (m)", UI.num(m._ch.toFixed(0), v => v != null && v !== undefined && LD.setCh(m, v)));
    fld("Mast side", UI.seg(["L", "R"], d.side, v => LD.setField(m, L, "side", v)));
    fld("T_S (mm)", UI.num(d.T, v => v > 0 && LD.setField(m, L, "T", v)));
    fld("Stagger b (mm)", UI.num(d.b, v => v != null && v !== undefined && LD.setField(m, L, "b", Math.abs(v))));
    fld("Stagger side", UI.seg(["L", "R"], d.bs, v => LD.setField(m, L, "bs", v)));
    form.appendChild(UI.el("span"));
    [[a, "Span before (i−1 → i)"], [m, "Span after (i → i+1)"]].forEach(([q, t]) => {
      const sp = LD.span(q, L), dd = q.lines[L]; grp(t + (sp && sp.h > 0 ? ` · R ${UI.fmtR(sp.Rexact)} m` : " · straight"));
      fld("Arc l (m)", UI.num(String(+sp.l.toFixed(2)), v => LD.setField(q, L, "lo", v === undefined ? dd.lo : v), { ph: sp.l.toFixed(0), derived: sp.auto }));
      fld("Versine h (mm)", UI.num(dd.h, v => v != null && v !== undefined && LD.setField(q, L, "h", Math.abs(v))));
      fld("Curves towards", UI.seg(["L", "R"], dd.h > 0 ? dd.hd : 0, v => LD.setField(q, L, "hd", v), dd.h <= 0));
    });
  }
  function renderRuler() {
    const L = LD.state.focus.line, ms = LD.lineMasts(L), f = LD.focusMasts(), all = LD.state.masts;
    c0 = all[0]._ch - 20; svg.setAttribute("width", PAD * 2 + (all[all.length - 1]._ch - c0) * SC); svg.innerHTML = "";
    const accent = cssv("--accent"), muted = cssv("--muted"), ink = cssv("--ink");
    for (let c = Math.ceil(c0 / 50) * 50; c < all[all.length - 1]._ch + 30; c += 50) { mk("line", { x1: X(c), x2: X(c), y1: 54, y2: 100, stroke: "currentColor", "stroke-opacity": .08 }); mk("text", { x: X(c), y: 116, "text-anchor": "middle", "font-size": 9, fill: muted }).textContent = (c / 1000).toFixed(2); }
    mk("line", { x1: 0, x2: PAD * 2 + (all[all.length - 1]._ch - c0) * SC, y1: 60, y2: 60, stroke: muted, "stroke-width": 1.5 });
    if (f) { const a = X(f[0]._ch) - 6, b = X(f[2]._ch) + 6; const lens = mk("rect", { x: a, y: 20, width: b - a, height: 66, rx: 10, fill: accent, "fill-opacity": .12, stroke: accent, "stroke-width": 1.5, cursor: "grab" }); lens.dataset.lens = 1; }
    ms.forEach((m, k) => {                                              // spans: coloured by the side the track curves towards
      const sp = LD.span(m, L); if (!sp) return; const x1 = X(m._ch), x2 = X(sp.nx._ch);
      const r = mk("rect", { x: x1 + 2, y: 68, width: Math.max(1, x2 - x1 - 4), height: 14, rx: 4, fill: !sp.dir ? "#c6d0da" : sp.dir > 0 ? "#8e44ad" : "#12807f", "fill-opacity": sp.dir ? .8 : .6, cursor: "pointer" }); r.dataset.span = k;
      if (x2 - x1 > 44) mk("text", { x: (x1 + x2) / 2, y: 78, "text-anchor": "middle", "font-size": 9, fill: sp.dir ? "#fff" : muted, "pointer-events": "none" }).textContent = sp.dir ? (sp.dir > 0 ? "L " : "R ") + UI.fmtR(sp.Rexact) : "∞";
    });
    all.forEach(m => {
      const on = !!m.lines[L], inF = f && f.includes(m), x = X(m._ch);
      const g = mk("g", { cursor: on ? "ew-resize" : "default", opacity: on ? 1 : .3 }); g.dataset.m = all.indexOf(m);
      mk("line", { x1: x, x2: x, y1: 48, y2: 60, stroke: inF ? accent : muted, "stroke-width": 2 }, g);
      mk("circle", { cx: x, cy: 60, r: inF ? 6 : 4.5, fill: inF ? accent : "var(--panel)", stroke: inF ? accent : muted, "stroke-width": 2 }, g);
      if (on) { const t = mk("text", { x, y: 44, "text-anchor": "start", "font-size": 9, fill: inF ? ink : muted, "font-weight": inF ? 700 : 400, transform: `rotate(-50 ${x} 44)` }, g); t.textContent = m.label; }
    });
    renderForm();
    const w = svg.parentNode, fc = f && X(f[1]._ch); if (f && !drag) w.scrollLeft = fc - w.clientWidth / 2;
  }
  svg.addEventListener("pointerdown", e => {
    const t = e.target, L = LD.state.focus.line, g = t.closest("g[data-m]");
    if (g) { const m = LD.state.masts[+g.dataset.m]; if (!m.lines[L]) return; drag = { type: "tick", m }; LD.goMast(m); svg.setPointerCapture(e.pointerId); }
    else if (t.dataset.lens) { drag = { type: "lens" }; svg.setPointerCapture(e.pointerId); }
    else if (t.dataset.span != null) LD.setFocus(L, Math.max(1, +t.dataset.span));
  });
  svg.addEventListener("pointermove", e => {
    if (!drag) return; const r = svg.getBoundingClientRect(), L = LD.state.focus.line, ms = LD.lineMasts(L);
    if (drag.type === "tick") { const k = ms.indexOf(drag.m), lo = k ? ms[k - 1]._ch + 5 : -1e9, hi = k < ms.length - 1 ? ms[k + 1]._ch - 5 : 1e9; LD.setCh(drag.m, Math.round(Math.max(lo, Math.min(hi, CH(e.clientX - r.left))))); }
    else { const ch = CH(e.clientX - r.left); let best = 1; ms.forEach((m, k) => { if (Math.abs(m._ch - ch) < Math.abs(ms[best]._ch - ch)) best = k; }); if (best !== LD.state.focus.idx) LD.setFocus(L, best); }
  });
  ["pointerup", "pointercancel"].forEach(t => svg.addEventListener(t, () => { drag = null; }));
  ruler.addEventListener("focusout", () => setTimeout(renderForm, 0));

  function renderAll() { if (view === "f") renderFilm(); else renderRuler(); }
  LD.on(renderAll);
  setView(view);
});
