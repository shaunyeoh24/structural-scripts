// PROTOTYPE 3 - Chainage ruler. The line drawn as a 1-D ruler: drag a tick to change a chainage, spans are coloured by curvature,
// a lens covers i-1..i+1 and is dragged (or clicked) to move the focus. Details of the focused support in a form underneath.
Shell.ready(() => {
  const body = Shell.panel("Line definition", "chainage ruler");
  body.innerHTML = `<div class="ld-nav-host"></div><div class="rl-wrap" id="rlw"><svg id="rl" height="124"></svg></div><div class="rl-form" id="rlf"></div>
  <p class="ld-note">Drag a tick to retype its chainage · click a span to focus it · drag the lens (or click a tick) to move the focus · span colour: purple = curves left, teal = curves right, grey = straight.</p>`;
  Shell.navBar(Shell.$q(".ld-nav-host", body));
  const svg = Shell.$q("#rl", body), form = Shell.$q("#rlf", body), NS = "http://www.w3.org/2000/svg", SC = 1.2, PAD = 30;
  const mk = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; };
  let c0 = 0, drag = null;
  const X = ch => PAD + (ch - c0) * SC, CH = x => c0 + (x - PAD) / SC;
  function renderForm() {
    if (form.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
    const L = LD.state.focus.line, f = LD.focusMasts(), ms = LD.lineMasts(L); form.innerHTML = ""; if (!f) return;
    const m = f[1], d = m.lines[L], prev = f[0].lines[L];
    const fld = (lab, key, val, fn, dis) => { const l = Shell.el("label", "", lab + `<input class="ld-in" value="${val}" ${dis ? "disabled" : ""}>`); const i = l.querySelector("input"); i.onfocus = () => i.select(); i.onchange = () => { const v = parseFloat(i.value); fn(v); }; i.onkeydown = e => { if (e.key === "Enter") i.blur(); }; form.appendChild(l); };
    fld("Chainage m", "ch", m._ch.toFixed(0), v => !isNaN(v) && LD.setCh(m, v));
    fld("R before (m)", "Rb", prev.R == null ? "" : prev.R, v => LD.setField(f[0], L, "R", isNaN(v) || v === 0 ? null : v));
    fld("R after (m)", "Ra", d.R == null ? "" : d.R, v => LD.setField(m, L, "R", isNaN(v) || v === 0 ? null : v));
    fld("b m", "b", d.b.toFixed(2), v => !isNaN(v) && LD.setField(m, L, "b", v));
    fld("T_S mm", "T", d.T, v => !isNaN(v) && LD.setField(m, L, "T", v));
    const sb = Shell.el("label", "", `Side<button class="ld-btn">${d.side > 0 ? "left" : "right"}</button>`); sb.querySelector("button").onclick = () => LD.setField(m, L, "side", -d.side); form.appendChild(sb);
    void ms;
  }
  function render() {
    const L = LD.state.focus.line, ms = LD.lineMasts(L), f = LD.focusMasts(), all = LD.state.masts;
    c0 = all[0]._ch - 20; svg.setAttribute("width", PAD * 2 + (all[all.length - 1]._ch - c0) * SC); svg.innerHTML = "";
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim(), muted = getComputedStyle(document.documentElement).getPropertyValue("--muted").trim(), ink = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim();
    for (let c = Math.ceil(c0 / 50) * 50; c < all[all.length - 1]._ch + 30; c += 50) { mk("line", { x1: X(c), x2: X(c), y1: 54, y2: 100, stroke: "currentColor", "stroke-opacity": .08 }); mk("text", { x: X(c), y: 116, "text-anchor": "middle", "font-size": 9, fill: muted }).textContent = (c / 1000).toFixed(2); }
    mk("line", { x1: 0, x2: PAD * 2 + (all[all.length - 1]._ch - c0) * SC, y1: 60, y2: 60, stroke: muted, "stroke-width": 1.5 });
    if (f) { const a = X(f[0]._ch) - 6, b = X(f[2]._ch) + 6; const lens = mk("rect", { x: a, y: 20, width: b - a, height: 66, rx: 10, fill: accent, "fill-opacity": .12, stroke: accent, "stroke-width": 1.5, cursor: "grab" }); lens.dataset.lens = 1; }
    ms.forEach((m, k) => {                                              // spans: R colour bar
      const nx = ms[k + 1]; if (!nx) return; const R = m.lines[L].R, x1 = X(m._ch), x2 = X(nx._ch);
      const r = mk("rect", { x: x1 + 2, y: 68, width: Math.max(1, x2 - x1 - 4), height: 14, rx: 4, fill: !R ? "#c6d0da" : R > 0 ? "#8e44ad" : "#12807f", "fill-opacity": R ? .8 : .6, cursor: "pointer" }); r.dataset.span = k;
      if (x2 - x1 > 44) mk("text", { x: (x1 + x2) / 2, y: 78, "text-anchor": "middle", "font-size": 9, fill: R ? "#fff" : muted, "pointer-events": "none" }).textContent = R ? "R" + Math.abs(R) : "∞";
    });
    all.forEach(m => {
      const on = !!m.lines[L], k = ms.indexOf(m), inF = f && f.includes(m), x = X(m._ch);
      const g = mk("g", { cursor: on ? "ew-resize" : "default", opacity: on ? 1 : .3 }); g.dataset.m = all.indexOf(m);
      mk("line", { x1: x, x2: x, y1: 48, y2: 60, stroke: inF ? accent : muted, "stroke-width": 2 }, g);
      mk("circle", { cx: x, cy: 60, r: inF ? 6 : 4.5, fill: inF ? accent : "var(--panel)", stroke: inF ? accent : muted, "stroke-width": 2 }, g);
      if (on) { const t = mk("text", { x, y: 44, "text-anchor": "start", "font-size": 9, fill: inF ? ink : muted, "font-weight": inF ? 700 : 400, transform: `rotate(-50 ${x} 44)` }, g); t.textContent = m.label; }
      void k;
    });
    renderForm();
    const w = svg.parentNode, fc = f && X(f[1]._ch); if (f && !drag) w.scrollLeft = fc - w.clientWidth / 2;
  }
  svg.addEventListener("pointerdown", e => {
    const t = e.target, L = LD.state.focus.line, ms = LD.lineMasts(L), g = t.closest("g[data-m]");
    if (g) { const m = LD.state.masts[+g.dataset.m]; if (!m.lines[L]) return; drag = { type: "tick", m }; LD.goMast(m); svg.setPointerCapture(e.pointerId); }
    else if (t.dataset.lens) { drag = { type: "lens", x0: e.clientX, idx0: LD.state.focus.idx }; svg.setPointerCapture(e.pointerId); }
    else if (t.dataset.span != null) LD.setFocus(L, Math.max(1, +t.dataset.span));
    void ms;
  });
  svg.addEventListener("pointermove", e => {
    if (!drag) return; const r = svg.getBoundingClientRect(), L = LD.state.focus.line;
    if (drag.type === "tick") { const ms = LD.lineMasts(L), k = ms.indexOf(drag.m), lo = k ? ms[k - 1]._ch + 5 : -1e9, hi = k < ms.length - 1 ? ms[k + 1]._ch - 5 : 1e9; LD.setCh(drag.m, Math.round(Math.max(lo, Math.min(hi, CH(e.clientX - r.left))))); }
    else { const ms = LD.lineMasts(L), ch = CH(e.clientX - r.left); let best = 1; ms.forEach((m, k) => { if (Math.abs(m._ch - ch) < Math.abs(ms[best]._ch - ch)) best = k; }); if (best !== LD.state.focus.idx) LD.setFocus(L, best); }
  });
  ["pointerup", "pointercancel"].forEach(t => svg.addEventListener(t, () => { drag = null; }));
  body.addEventListener("focusout", () => setTimeout(renderForm, 0));
  LD.on(render); render();
});
