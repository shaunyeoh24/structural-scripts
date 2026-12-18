/* Prototype 2 — Ruler: set the stretch, then click along a chainage ruler to drop masts; drag to move. */
(function () {
const { h, $, fmtCh, parseCh, fm, state: st } = TK;
TK.header();
const body = $("#pbody"), foot = $("#pfoot"); body.classList.add("fit");
let ppm = 5, userZoom = false;

const fromI = h("input", { class: "txt", placeholder: "K 30.000", spellcheck: "false" }), toI = h("input", { class: "txt", placeholder: "K 30.400", spellcheck: "false" });
const setB = h("button", { class: "btn pri", type: "button", onclick: () => commitRange() }, "Create the line");
const form = h("div", { class: "sec" }, h("div", { class: "sh" }, "1 · How much line are we defining?"), h("div", { class: "sb" },
  h("div", { class: "stretch" }, h("label", null, "From chainage", fromI), h("label", null, "To chainage", toI)),
  h("div", { style: "display:flex;gap:8px;align-items:center;margin-top:10px" }, setB, h("span", { class: "lab" }, "or"), h("button", { class: "btn", type: "button", onclick: () => { fromI.value = "K 30.000"; toI.value = "K 30.400"; commitRange(); } }, "Use K 30.000 – 30.400"))));
const sum = h("div", { class: "sumline" });
const snapSeg = TK.seg([[0.1, "0.1 m"], [1, "1 m"], [5, "5 m"], [10, "10 m"]], 1, v => { st.snap = v; });
const zoom = h("input", { type: "range", min: 1, max: 18, step: 0.5, value: ppm, oninput: e => { ppm = +e.target.value; userZoom = true; renderRuler(); } });
const tbar = h("div", { class: "tbar" }, h("span", { class: "lab" }, "Snap"), snapSeg, h("span", { class: "lab" }, "Zoom"), zoom);
const rul = h("div", { class: "rul" }), wrap = h("div", { class: "rwrap" }, rul);
const insp = TK.inspector();
const work = h("div", { class: "grow col" }, sum, tbar,
  h("div", { class: "lab" }, "Chainage ruler — click to drop a mast · drag a handle to move it"), wrap);
body.append(form, work, h("details", { class: "sec" }, h("summary", null, "Refine selected mast ", h("span", { class: "chip" }, "optional")), h("div", { class: "sb" }, insp)));
foot.append(h("button", { class: "btn sm", onclick: () => TK.undo() }, "↶ Undo"), h("button", { class: "btn sm", onclick: () => TK.redo() }, "↷ Redo"), h("span", { class: "sp" }), h("button", { class: "btn sm ghost", onclick: () => { TK.sample(); } }, "Load sample"), h("button", { class: "btn sm ghost", onclick: () => TK.clear() }, "Clear"));
const view = TK.mount($("#view"), { drag: true, hint: "<b>Set the stretch of line</b>Enter a start and end chainage on the left — the straight track spawns, then click along the ruler to drop masts." });

function commitRange() {
  const a = parseCh(fromI.value), b = parseCh(toI.value);
  if (!isFinite(a) || !isFinite(b)) return TK.toast("Enter both chainages, e.g. 30.000 and 30.400");
  if (b - a < 20) return TK.toast("The stretch must be at least 20 m long");
  if (b - a > 20000) return TK.toast("Keep it under 20 km for now");
  userZoom = false; TK.setRange(a, b); view.follow = true; view.frame(0);
}
[fromI, toI].forEach(i => i.addEventListener("keydown", e => { if (e.key === "Enter") commitRange(); }));

const range = () => { if (!st.range && !st.masts.length) return null; let a = st.range ? st.range.a : 1e12, b = st.range ? st.range.b : -1; st.masts.forEach(m => { a = Math.min(a, m.ch); b = Math.max(b, m.ch); }); return { a: Math.floor(a / 10) * 10, b: Math.ceil(b / 10) * 10 }; };
const Y0 = 22;
function renderRuler() {
  const r = range(); rul.innerHTML = "";
  form.style.display = r ? "none" : ""; work.style.display = r ? "" : "none";
  if (!r) return;
  if (!userZoom) { ppm = Math.max(1.5, Math.min(14, (wrap.clientHeight - 40) / (r.b - r.a))); zoom.value = ppm; }
  const y = c => Y0 + (c - r.a) * ppm, H = y(r.b) + 24;
  rul.style.height = H + "px";
  sum.innerHTML = ""; sum.append(h("span", null, "Stretch ", h("b", null, fmtCh(r.a)), " → ", h("b", null, fmtCh(r.b)), "  ·  ", h("b", null, fm(r.b - r.a) + " m")), h("span", { class: "sp" }), h("button", { class: "btn sm ghost", onclick: () => { fromI.value = fmtCh(r.a); toI.value = fmtCh(r.b); TK.setRange(null); render(); } }, "Change"));
  rul.append(h("div", { class: "ax" }));
  const maj = ppm >= 6 ? 50 : ppm >= 2.5 ? 100 : 250, min = ppm >= 6 ? 10 : ppm >= 2.5 ? 50 : 50;
  for (let c = Math.ceil(r.a / min) * min; c <= r.b; c += min) { const M = c % maj === 0; rul.append(h("div", { class: "tk" + (M ? " mj" : ""), style: "top:" + y(c) + "px" })); if (M) rul.append(h("div", { class: "tl", style: "top:" + y(c) + "px" }, fmtCh(c))); }
  if (st.range) { const ra = st.range; if (ra.a > r.a) rul.append(h("div", { class: "oob", style: `top:${Y0}px;height:${(ra.a - r.a) * ppm}px` })); }
  st.masts.forEach((m, i) => {
    const sp = TK.span(i);
    if (sp) { const t = y(m.ch), hh = sp.l * ppm; rul.append(h("div", { class: "span " + (sp.cv === "L" ? "cl" : sp.cv === "R" ? "cr" : ""), style: `top:${t}px;height:${hh}px` }));
      if (hh > 22) rul.append(h("div", { class: "sl", style: "top:" + (t + hh / 2) + "px" }, fm(sp.l) + " m" + (sp.cv ? (sp.cv === "L" ? " ⟲" : " ⟳") : ""))); }
  });
  st.masts.forEach(m => {
    const on = m.id === st.sel, top = y(m.ch);
    const hd = h("div", { class: "mh" + (on ? " on" : "") + (Date.now() - 0 && performance.now() - m.born < 500 ? " new" : ""), style: "top:" + top + "px", title: "Drag to move · click to select" });
    hd.addEventListener("pointerdown", e => { e.stopPropagation(); hd.setPointerCapture(e.pointerId); drag = { id: m.id, y0: e.clientY, moved: false }; });
    rul.append(hd, h("div", { class: "ml" + (on ? " on" : ""), style: "top:" + top + "px" }, fmtCh(m.ch), m.side === "R" || m.st ? h("small", null, (m.side === "R" ? "R" : "L") + (m.st ? " · " + m.st : "")) : null));
  });
  rul.append(gh, gt);
  const o = rul.querySelector(".mh.on"); if (o && !drag) o.scrollIntoView({ block: "nearest" });
}
const gh = h("div", { class: "gh" }), gt = h("div", { class: "gt" });
let drag = null;
const chAt = e => { const r = range(), b = rul.getBoundingClientRect(); const c = r.a + (e.clientY - b.top - Y0) / ppm, q = st.snap || 1; return Math.round(c / q) * q; };
rul.addEventListener("pointermove", e => {
  const r = range(); if (!r) return;
  if (drag) {
    if (!drag.moved && Math.abs(e.clientY - drag.y0) > 3) drag.moved = true;
    if (drag.moved) { const i = TK.idx(drag.id), lo = i > 0 ? st.masts[i - 1].ch + 1 : r.a - 1e6, hi = i < st.masts.length - 1 ? st.masts[i + 1].ch - 1 : 1e9; const c = Math.round(Math.min(hi, Math.max(lo, chAt(e))) * 10) / 10; if (c !== TK.byId(drag.id).ch) TK.set(drag.id, { ch: c }, "drag"); }
    return;
  }
  const c = chAt(e); const over = e.target.classList.contains("mh");
  if (over || c < r.a || c > r.b) { gh.style.display = gt.style.display = "none"; TK.setGhost(null); return; }
  const top = Y0 + (c - r.a) * ppm; gh.style.display = gt.style.display = "block"; gh.style.top = top + "px"; gt.style.top = top + "px";
  const prev = [...st.masts].reverse().find(m => m.ch < c); gt.textContent = fmtCh(c) + (prev ? "   +" + fm(c - prev.ch) + " m" : ""); TK.setGhost(c);
});
rul.addEventListener("pointerup", e => {
  if (drag) { const d = drag; drag = null; if (!d.moved) TK.select(d.id); return; }
  const r = range(); if (!r || e.target.classList.contains("mh")) return; const c = chAt(e); if (c < 0) return;
  const id = TK.add(c); if (id) TK.select(id);
});
rul.addEventListener("pointerleave", () => { gh.style.display = gt.style.display = "none"; TK.setGhost(null); });
window.addEventListener("keydown", e => { if ((e.key === "Backspace") && st.sel && !/INPUT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); TK.remove(st.sel); } });
function render() { renderRuler(); insp.refresh(); }
TK.on(render); new ResizeObserver(() => requestAnimationFrame(() => { if (!userZoom) renderRuler(); })).observe(wrap); render();
if (/sample/.test(location.hash)) { TK.sample(); TK.setRange(29960, 30360); }
else if (/range/.test(location.hash)) { fromI.value = "30.000"; toI.value = "30.400"; commitRange(); [30.03, 30.088, 30.14].forEach(c => TK.add(c * 1000)); }
})();
