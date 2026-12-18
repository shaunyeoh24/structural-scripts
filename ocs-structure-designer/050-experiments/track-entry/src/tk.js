/* Track geometry entry — shared engine: model + undo, centreline geometry, 3D/plan viewport with view cube, small UI kit.
   Model: masts[] sorted by chainage. Only `ch` is required; everything else is optional refinement.
   mast = {id, ch (m), side:'L'|'R' (mast side), st (stagger mm), ss:'L'|'R' (side of axis the wire sits on),
           cv:0|'L'|'R' (curve of the span AFTER this mast), h (span versine mm), born}                                  */
(function () {
"use strict";
const TK = window.TK = {};
const PAD = 40, GAUGE = 1.435, MAST_H = 8.0, ARM_Z = 5.9, WIRE_Z = 5.3, MAST_OFF = 3.0, STAG_VIS = 4, FOV = 40 * Math.PI / 180;
TK.noAnim = /noanim/.test(location.hash);
const st = TK.state = { masts: [], range: null, sel: null, hover: null, ghost: null, tool: "select", snap: 1 };
let uid = 1, G = null;
const subs = [];
TK.on = f => subs.push(f);
TK.G = () => G;
window.addEventListener("error", e => document.documentElement.setAttribute("data-err", String(e.message)));

/* ---------------------------------------------------------------- chainage text */
/* A chainage label reads  [prefix] km.mmm [line]  e.g. "K 33.832 UL2".
   prefix: the track (route) chainage code, shared by every line on it. Empty until the user sets one.
   line:   the name of the line the masts belong to (a track carries several lines: UL1, UL2, DL1 ...). Empty until named.
   Lines are modelled now so masts can be grouped by line later; there is one line and no UI to add more yet. */
TK.prefix = "";
TK.setPrefix = p => { p = String(p || "").replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 2); if (p === TK.prefix) return false; TK.prefix = p; changed(true); return true; };
TK.cleanLine = n => String(n || "").replace(/[^A-Za-z0-9-]/g, "").toUpperCase().slice(0, 6);
TK.lines = [{ id: 1, name: "" }];
TK.lineId = 1;
TK.line = () => TK.lines.find(l => l.id === TK.lineId) || TK.lines[0];
TK.setLineName = n => { n = TK.cleanLine(n); const l = TK.line(); if (n === l.name) return false; l.name = n; changed(true); return true; };
TK.chNum = m => {   // just the number part, km.mmm[,d]
  const r = Math.round(m * 10) / 10, km = Math.floor(r / 1000), rest = r - km * 1000, w = Math.floor(rest + 1e-9), f = Math.round((rest - w) * 10);
  return km + "." + String(w).padStart(3, "0") + (f ? "," + f : "");
};
TK.fmtCh = (m, o) => {   // o.noLine: leave the line name off (e.g. inside a table that is already one line)
  const ln = o && o.noLine ? "" : TK.line().name;
  return (TK.prefix ? TK.prefix + " " : "") + TK.chNum(m) + (ln ? " " + ln : "");
};
TK.parseCh = s => {
  s = String(s).trim().replace(/^[A-Za-z]+\s*/, "").replace(/\s+[A-Za-z][A-Za-z0-9-]*$/, "").replace(/\s/g, "");   // drop the prefix and a trailing line name
  if (!s) return NaN;
  let tenth = 0;
  if (s.includes(",")) { const p = s.split(","); tenth = (+p[1] || 0) / 10; s = p[0]; }
  if (!/^\d+(\.\d+)?$/.test(s)) return NaN;
  const v = +s;
  return Math.round(((v < 1000 ? v * 1000 : v) + tenth) * 10) / 10;
};
const fm = (x, d = 1) => (Math.abs(x - Math.round(x)) < 0.05 ? String(Math.round(x)) : x.toFixed(d));
TK.fm = fm;

/* ---------------------------------------------------------------- history */
const undoS = [], redoS = [];
let lastKey = null, lastT = 0;
const snap = () => JSON.stringify({ m: st.masts, r: st.range });
function restore(s) {
  const o = JSON.parse(s); st.masts = o.m; st.range = o.r;
  if (st.sel && !TK.byId(st.sel)) st.sel = null;
  changed();
}
TK.edit = (fn, key) => {
  const now = performance.now();
  if (!(key && key === lastKey && now - lastT < 900)) { undoS.push(snap()); if (undoS.length > 120) undoS.shift(); }
  lastKey = key || null; lastT = now; redoS.length = 0;
  fn(st); st.masts.sort((a, b) => a.ch - b.ch); changed();
};
TK.undo = () => { if (!undoS.length) return false; redoS.push(snap()); restore(undoS.pop()); lastKey = null; return true; };
TK.redo = () => { if (!redoS.length) return false; undoS.push(snap()); restore(redoS.pop()); lastKey = null; return true; };
TK.canUndo = () => undoS.length > 0; TK.canRedo = () => redoS.length > 0;

/* ---------------------------------------------------------------- mast operations */
TK.byId = id => st.masts.find(m => m.id === id) || null;
TK.idx = id => st.masts.findIndex(m => m.id === id);
const clash = (ch, except) => st.masts.some(m => m !== except && Math.abs(m.ch - ch) < 1);
TK.clash = clash;
const mk = (ch, p) => Object.assign({ id: uid++, line: TK.lineId, ch, side: "L", st: 0, ss: "R", cv: 0, h: 0, born: performance.now() }, p || {});
TK.add = (ch, p) => {
  ch = Math.round(ch * 10) / 10;
  if (!(ch >= 0)) return null;
  if (clash(ch)) { TK.toast(TK.fmtCh(ch) + " is within 1 m of an existing mast"); return null; }
  const m = mk(ch, p); TK.edit(s => s.masts.push(m)); return m.id;
};
TK.addMany = (list, p) => {
  const ok = list.map(c => Math.round(c * 10) / 10).filter(c => c >= 0 && !clash(c));
  if (!ok.length) return [];
  const ms = ok.map((c, i) => mk(c, typeof p === "function" ? p(c, i) : p));
  TK.edit(s => ms.forEach(m => s.masts.push(m))); return ms.map(m => m.id);
};
TK.set = (id, patch, key) => { const m = TK.byId(id); if (!m) return; TK.edit(() => Object.assign(m, patch), key); };
TK.setAllMasts = (patch) => TK.edit(s => s.masts.forEach(m => Object.assign(m, patch)));
TK.remove = id => { const m = TK.byId(id); if (!m) return; TK.edit(s => { s.masts = s.masts.filter(o => o !== m); if (s.sel === id) s.sel = null; }); };
TK.clear = () => TK.edit(s => { s.masts = []; s.range = null; s.sel = null; });
TK.replaceMasts = (list, key) => TK.edit(s => { s.masts = list; if (s.sel && !list.some(m => m.id === s.sel)) s.sel = null; }, key);
TK.newMast = mk;

/* ---------------------------------------------------------------- .ocs files (JSON)
   A .ocs file is plain JSON: { format:"ocs", version, name, prefix, lineId, lines[], range, masts[] }.
   `version` lets a later build read old files: add a migration in MIGRATE (version n -> n+1) when the shape changes. */
TK.FILE_VERSION = 1;
const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, +v || 0));
/* the saved content (no timestamp, so two calls compare equal when nothing changed) */
TK.serialize = extra => Object.assign({
  format: "ocs", version: TK.FILE_VERSION, name: "",
  prefix: TK.prefix, lineId: TK.lineId, lines: TK.lines.map(l => ({ id: l.id, name: l.name })), range: st.range,
}, extra || {}, {
  masts: st.masts.map(m => ({ id: m.id, line: m.line, ch: m.ch, side: m.side, st: m.st, ss: m.ss, cv: m.cv, h: m.h })),
});
/* text written to disk: the header fields one per line, then one mast per line (readable, diff-friendly) */
TK.toFileText = doc => {
  const { masts, ...rest } = doc;
  const L = Object.keys(rest).map(k => "  " + JSON.stringify(k) + ": " + JSON.stringify(rest[k]));
  L.push('  "masts": [\n' + masts.map(m => "    " + JSON.stringify(m)).join(",\n") + "\n  ]");
  return "{\n" + L.join(",\n") + "\n}\n";
};
const MIGRATE = {};   // e.g. MIGRATE[1] = o => { ...turn a version-1 object into version 2...; return o; }
/* Parse + validate file text and, if it is good, make it the current document (history is reset: a file is a new start).
   Returns { ok:true, name, count } or { ok:false, error }. Nothing changes when it fails, or when dry is true (check only). */
TK.loadFileText = (text, dry) => {
  let o; try { o = JSON.parse(text); } catch (e) { return { ok: false, error: "it is not valid JSON" }; }
  if (!o || o.format !== "ocs") return { ok: false, error: "it is not an OCS track file" };
  if (!Number.isInteger(o.version) || o.version < 1) return { ok: false, error: "it has no version number" };
  if (o.version > TK.FILE_VERSION) return { ok: false, error: "it was saved by a newer version of the app (v" + o.version + ")" };
  while (o.version < TK.FILE_VERSION) { const f = MIGRATE[o.version]; if (!f) return { ok: false, error: "no way to upgrade version " + o.version }; o = f(o); }
  if (!Array.isArray(o.masts)) return { ok: false, error: "the mast list is missing" };
  const lines = Array.isArray(o.lines) && o.lines.length ? o.lines.map((l, i) => ({ id: Number.isFinite(+l.id) ? +l.id : i + 1, name: TK.cleanLine(l.name) })) : [{ id: 1, name: "" }];
  const lineId = lines.some(l => l.id === o.lineId) ? o.lineId : lines[0].id;
  const ms = [];
  for (let i = 0; i < o.masts.length; i++) {
    const m = o.masts[i];
    if (!m || !Number.isFinite(+m.ch) || +m.ch < 0) return { ok: false, error: "mast " + (i + 1) + " has no valid chainage" };
    ms.push(mk(Math.round(+m.ch * 10) / 10, {
      line: lines.some(l => l.id === m.line) ? m.line : lineId,
      side: m.side === "R" ? "R" : "L", st: clampN(m.st, 0, 500), ss: m.ss === "L" ? "L" : "R",
      cv: m.cv === "L" || m.cv === "R" ? m.cv : 0, h: clampN(m.h, 0, 500),
    }));
  }
  ms.sort((a, b) => a.ch - b.ch);
  for (let i = 1; i < ms.length; i++) if (ms[i].ch - ms[i - 1].ch < 1) return { ok: false, error: "two masts are within 1 m of each other" };
  if (dry) return { ok: true, name: String(o.name || ""), count: ms.length };
  TK.lines = lines; TK.lineId = lineId; TK.prefix = String(o.prefix || "").replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 2);
  st.masts = ms; st.range = o.range && Number.isFinite(+o.range.a) && Number.isFinite(+o.range.b) ? { a: +o.range.a, b: +o.range.b } : null; st.sel = null;
  undoS.length = 0; redoS.length = 0; lastKey = null;
  changed();
  return { ok: true, name: String(o.name || ""), count: ms.length };
};
TK.setRange = (a, b) => TK.edit(s => { s.range = (a == null) ? null : { a, b } }, "range");
TK.select = id => { st.sel = id; if (TK.view) TK.view.reveal(id); changed(true); };
TK.setGhost = (ch, p) => { const pk = p ? JSON.stringify(p) : ""; if (st.ghost === ch && st.ghostK === pk) return; st.ghost = ch; st.ghostP = p || null; st.ghostK = pk; if (ch != null && G && (ch > G.b - 8 || ch < G.a + 8)) rebuild(); if (TK.view) { TK.view.redraw(); if (TK.view.ensureGhost) TK.view.ensureGhost(); } };
TK.setTool = t => { st.tool = t; st.ghost = null; changed(true); };
TK.span = i => {
  const a = st.masts[i], b = st.masts[i + 1]; if (!a || !b) return null;
  const l = b.ch - a.ch, k = a.cv && a.h ? (a.cv === "L" ? 1 : -1) * 8 * (a.h / 1000) / (l * l) : 0;
  return { l, k, h: a.cv ? a.h : 0, cv: a.cv, R: k ? 1 / Math.abs(k) : Infinity };
};

/* ---------------------------------------------------------------- centreline geometry (arc per span, chainage = arc length) */
let anchorS = null;
function rebuild() {
  const M = st.masts; let a = Infinity, b = -Infinity;
  if (M.length) { a = M[0].ch - PAD; b = M[M.length - 1].ch + PAD; }
  if (st.range) { a = Math.min(a, st.range.a); b = Math.max(b, st.range.b); }
  if (st.ghost != null && isFinite(a)) { a = Math.min(a, st.ghost - PAD); b = Math.max(b, st.ghost + PAD); }
  if (!isFinite(a) || b <= a) { G = null; anchorS = null; return; }
  if (anchorS == null) anchorS = M.length ? M[0].ch : (st.range ? st.range.a : a);
  a = anchorS - Math.ceil(anchorS - a); b = anchorS + Math.ceil(b - anchorS);
  const ds = 1, n = Math.round((b - a) / ds), iA = Math.round((anchorS - a) / ds);
  const K = new Float64Array(n);
  for (let i = 0; i < M.length - 1; i++) {
    const sp = TK.span(i); if (!sp || !sp.k) continue;
    const lo = Math.max(0, Math.ceil((M[i].ch - a) / ds - 0.5)), hi = Math.min(n - 1, Math.ceil((M[i + 1].ch - a) / ds - 0.5) - 1);
    for (let q = lo; q <= hi; q++) K[q] = sp.k;
  }
  const X = new Float64Array(n + 1), Y = new Float64Array(n + 1), T = new Float64Array(n + 1);
  let x = 0, y = 0, th = 0; X[iA] = 0; Y[iA] = 0; T[iA] = 0;
  for (let i = iA; i < n; i++) { const k = K[i]; x += Math.cos(th + k * ds / 2) * ds; y += Math.sin(th + k * ds / 2) * ds; th += k * ds; X[i + 1] = x; Y[i + 1] = y; T[i + 1] = th; }
  x = 0; y = 0; th = 0;
  for (let i = iA - 1; i >= 0; i--) { const k = K[i]; x -= Math.cos(th - k * ds / 2) * ds; y -= Math.sin(th - k * ds / 2) * ds; th -= k * ds; X[i] = x; Y[i] = y; T[i] = th; }
  G = { a, b, ds, n, X, Y, T };
}
TK.at = s => {
  if (!G) return { x: 0, y: 0, th: 0 };
  const t = Math.min(G.n, Math.max(0, (s - G.a) / G.ds)), i = Math.min(G.n - 1, Math.floor(t)), f = t - i;
  const j = Math.min(G.n, i + 1);
  return { x: G.X[i] + (G.X[j] - G.X[i]) * f, y: G.Y[i] + (G.Y[j] - G.Y[i]) * f, th: G.T[i] + (G.T[j] - G.T[i]) * f };
};
TK.nearest = (x, y) => {
  if (!G) return null; let bi = 0, bd = Infinity;
  for (let i = 0; i <= G.n; i++) { const d = (G.X[i] - x) ** 2 + (G.Y[i] - y) ** 2; if (d < bd) { bd = d; bi = i; } }
  const th = G.T[bi], lat = (x - G.X[bi]) * -Math.sin(th) + (y - G.Y[bi]) * Math.cos(th);
  return { s: G.a + bi * G.ds, lat, d: Math.sqrt(bd) };
};
function pose(m, chOverride) {
  const ch = chOverride == null ? m.ch : chOverride, p = TK.at(ch), nx = -Math.sin(p.th), ny = Math.cos(p.th);
  const ms = (m.side === "L" ? 1 : -1) * MAST_OFF, ws = (m.ss === "L" ? 1 : -1) * (m.st / 1000) * STAG_VIS;
  return { ax: p.x, ay: p.y, bx: p.x + nx * ms, by: p.y + ny * ms, wx: p.x + nx * ws, wy: p.y + ny * ws, th: p.th, nx, ny };
}

function changed(selOnly) {
  if (!selOnly) rebuild();
  subs.forEach(f => f(!!selOnly));
  if (TK.view) { TK.view.onData(!!selOnly); TK.view.redraw(); }
}

/* ---------------------------------------------------------------- small UI kit */
const h = TK.h = (tag, props, ...kids) => {
  const e = document.createElement(tag);
  for (const k in (props || {})) {
    const v = props[k]; if (v == null || v === false) continue;
    if (k === "class") e.className = v; else if (k === "style") e.style.cssText = v; else if (k === "html") e.innerHTML = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v);
  }
  kids.flat(9).forEach(c => { if (c == null || c === false) return; e.append(c.nodeType ? c : String(c)); });
  return e;
};
TK.$ = (s, r) => (r || document).querySelector(s);
let toastEl, toastT;
TK.toast = msg => {
  if (!toastEl) { toastEl = h("div", { class: "toast" }); document.body.append(toastEl); }
  toastEl.textContent = msg; toastEl.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("on"), 2200);
};
TK.seg = (opts, val, on) => {
  const el = h("div", { class: "seg" });
  const bs = opts.map(([v, lab]) => { const b = h("button", { type: "button", onclick: () => { el.set(v); on && on(v); } }, lab); b._v = v; return b; });
  el.append(...bs);
  el.set = v => { el.value = v; bs.forEach(b => b.classList.toggle("on", String(b._v) === String(v))); };
  el.set(val); return el;
};
TK.scrub = (input, o) => {
  const { min = 0, max = 1e9, step = 1, px = 3 } = o; let d = null;
  input.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    d = { x: e.clientX, v: +input.value || 0, on: false, foc: document.activeElement === input };
  });
  window.addEventListener("pointermove", e => {
    if (!d) return; const dx = e.clientX - d.x;
    if (!d.on && Math.abs(dx) > 3) { d.on = true; input.parentNode.classList.add("drag"); input.focus(); document.body.style.userSelect = "none"; }
    if (d.on) {
      const v = Math.min(max, Math.max(min, Math.round((d.v + Math.round(dx / px) * step) / step) * step));
      input.value = String(+v.toFixed(3)); input.dispatchEvent(new Event("change")); input.select();
    }
  });
  window.addEventListener("pointerup", () => {
    if (d && d.on) { input.parentNode.classList.remove("drag"); document.body.style.userSelect = ""; input.select(); }
    d = null;
  });
  input.addEventListener("dragstart", e => e.preventDefault());
};
TK.numBox = (o, on) => {
  const input = h("input", { type: "number", min: o.min, max: o.max, step: o.step || 1, inputmode: "decimal" });
  const el = h("label", { class: "num" }, input, o.unit ? h("span", null, o.unit) : null);
  TK.scrub(input, o);
  input.addEventListener("change", () => {
    let v = +input.value; if (!isFinite(v)) v = o.min || 0;
    v = Math.min(o.max == null ? 1e9 : o.max, Math.max(o.min == null ? -1e9 : o.min, v)); on(v);
  });
  input.addEventListener("focus", () => setTimeout(() => input.select(), 0));
  el.set = v => { if (document.activeElement !== input) input.value = String(+(+v).toFixed(3)); };
  el.input = input; return el;
};
TK.commitCh = (id, text) => {
  const v = TK.parseCh(text), m = TK.byId(id);
  if (!m || !isFinite(v)) return false;
  if (clash(v, m)) { TK.toast("Another mast is within 1 m of " + TK.fmtCh(v)); return false; }
  TK.set(id, { ch: v }, "ch"); return true;
};
TK.inspector = function () {
  const root = h("div", { class: "insp" }); let cur = null; const F = {};
  const cvOpts = [[0, "Straight"], ["L", "Left"], ["R", "Right"]], lr = [["L", "Left"], ["R", "Right"]];
  function build() {
    root.innerHTML = "";
    F.ttl = h("span"); F.del = h("button", { class: "btn sm ghost", type: "button", onclick: () => TK.remove(cur) }, "Delete");
    F.ch = h("input", { class: "txt", spellcheck: "false", "aria-label": "Chainage" });
    F.ch.addEventListener("change", () => { if (!TK.commitCh(cur, F.ch.value)) upd(); });
    F.ch.addEventListener("focus", () => setTimeout(() => F.ch.select(), 0));
    F.side = TK.seg(lr, "L", v => TK.set(cur, { side: v }));
    F.st = TK.numBox({ min: 0, max: 600, step: 10, unit: "mm" }, v => TK.set(cur, { st: v }, "st"));
    F.ss = TK.seg(lr, "R", v => TK.set(cur, { ss: v }));
    F.cv = TK.seg(cvOpts, 0, v => { const m = TK.byId(cur); TK.set(cur, { cv: v, h: v ? (m.h || 250) : 0 }); });
    F.h = TK.numBox({ min: 0, max: 500, step: 5, unit: "mm" }, v => { const m = TK.byId(cur); TK.set(cur, { h: v, cv: v > 0 ? (m.cv || "L") : 0 }, "h"); });
    F.ro = h("div", { class: "ro" });
    root.append(
      h("div", { class: "ttl" }, F.ttl, h("span", { class: "sp" }), F.del),
      h("div", { class: "row" }, h("span", null, "Chainage"), h("div", null, F.ch)),
      h("div", { class: "row" }, h("span", null, "Mast on the"), h("div", null, F.side)),
      h("div", { class: "row" }, h("span", null, "Stagger"), h("div", null, F.st, TK.noWireRow ? null : [h("span", { class: "lab" }, "wire on"), F.ss])),   // TK.noWireRow: a page can leave the wire-side control out
      h("div", { class: "row" }, h("span", null, "Track curves"), h("div", null, F.cv)),
      h("div", { class: "row" }, h("span", null, "Span versine"), h("div", null, F.h)),
      F.ro);
  }
  function upd() {
    const m = TK.byId(cur); if (!m) return; const i = TK.idx(cur), s = TK.span(i);
    F.ttl.textContent = "Mast " + (i + 1) + " of " + st.masts.length;
    if (document.activeElement !== F.ch) F.ch.value = TK.fmtCh(m.ch);
    F.side.set(m.side); F.st.set(m.st); F.ss.set(m.ss); F.cv.set(m.cv || 0); F.h.set(m.h || 0);
    const last = !s; F.cv.style.opacity = F.h.style.opacity = last ? .4 : 1; F.cv.style.pointerEvents = F.h.style.pointerEvents = last ? "none" : "";
    F.ro.innerHTML = last ? "No span after the last mast." :
      "Span after: <b>" + fm(s.l) + " m</b>" + (s.k ? " · R ≈ <b>" + Math.round(s.R) + " m</b>" : " · straight");
  }
  root.refresh = () => {
    const m = TK.byId(st.sel);
    if (!m) { cur = null; root.innerHTML = ""; root.append(h("div", { class: "insp-empty" }, "Select a mast (here or in the view) to refine its side, stagger or curve.")); return; }
    if (m.id !== cur) { cur = m.id; build(); }
    upd();
  };
  root.refresh(); return root;
};
TK.sample = () => {
  const ms = []; for (let i = 0; i < 12; i++) ms.push(TK.newMast(30000 + i * 28, { side: "L", st: 350, ss: "R", cv: i < 11 ? "L" : 0, h: i < 11 ? 393 : 0 }));
  ms.forEach((m, i) => { if (i > 5) { m.ss = i % 2 ? "L" : "R"; } });
  TK.replaceMasts(ms); TK.select(ms[3].id); if (TK.view) TK.view.frame(0);
};
TK.header = (n, title) => { document.addEventListener("keydown", e => {
  const t = e.target, typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA");
  if ((e.ctrlKey || e.metaKey) && !typing && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? TK.redo() : TK.undo(); }
  else if ((e.ctrlKey || e.metaKey) && !typing && e.key.toLowerCase() === "y") { e.preventDefault(); TK.redo(); }
  else if (!typing && (e.key === "Delete") && st.sel) TK.remove(st.sel);
}); };

/* ---------------------------------------------------------------- viewport */
TK.mount = function (host, opts) {
  opts = opts || {};
  const V = { yaw: -1.05, pitch: 0.55, dist: 140, tx: 0, ty: 0, tz: 2, ortho: false, follow: true, labels: true };
  if (opts.view) { V.yaw = opts.view.yaw; V.pitch = opts.view.pitch; }   // the starting (and Home) camera angle
  const css = getComputedStyle(document.documentElement), C = n => css.getPropertyValue(n).trim();
  const FONT = 'Inter,"Segoe UI",system-ui,sans-serif';
  host.classList.add("view");
  const cv = h("canvas", { class: "main" }); host.append(cv);
  const ctx = cv.getContext("2d");
  const hint = h("div", { class: "vhint" }, h("div", { class: "box", html: opts.hint || "<b>Nothing here yet</b>Add the first mast and the line appears." }));
  const stat = h("div", { class: "vstat" }); const keys = h("div", { class: "vkeys", html: "drag: orbit · right-drag / Shift: pan · wheel: zoom" });
  const cube = h("canvas", { width: 224, height: 224 });
  const ico = d => '<svg viewBox="0 0 24 24"><path d="' + d + '"/></svg>';
  const bHome = h("button", { class: "vbtn", title: "Frame the whole line", html: ico("M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10") });
  const bOrtho = h("button", { class: "vbtn", title: "Perspective / orthographic", html: "3D" });
  const bLab = h("button", { class: "vbtn on", title: "Chainage labels", html: ico("M4 7h16M4 12h10M4 17h13") });
  host.append(hint, stat, keys, h("div", { class: "vc" }, cube, h("div", { class: "vbtns" }, bHome, bOrtho, bLab)));
  let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, F = 1, So = 1, needs = true, tween = null, dragging = false, hits = [], down = null, hoverFace = -1;

  function resize() {
    const r = host.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(10, r.width); H = Math.max(10, r.height); cv.width = W * dpr; cv.height = H * dpr; needs = true;
  }
  new ResizeObserver(() => requestAnimationFrame(resize)).observe(host); resize();

  /* ---- camera maths */
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function basis() {
    const cp = Math.cos(V.pitch), sp = Math.sin(V.pitch);
    const eye = [V.tx + V.dist * cp * Math.cos(V.yaw), V.ty + V.dist * cp * Math.sin(V.yaw), V.tz + V.dist * sp];
    const f = norm([V.tx - eye[0], V.ty - eye[1], V.tz - eye[2]]), r = norm(cross(f, [0, 0, 1])), u = cross(r, f);
    return { eye, f, r, u };
  }
  let B = basis();
  function pr(x, y, z) {
    const dx = x - B.eye[0], dy = y - B.eye[1], dz = z - B.eye[2];
    const px = dx * B.r[0] + dy * B.r[1] + dz * B.r[2], py = dx * B.u[0] + dy * B.u[1] + dz * B.u[2], pz = dx * B.f[0] + dy * B.f[1] + dz * B.f[2];
    if (V.ortho) return [cx + px * So, cy - py * So, pz];
    if (pz < 0.6) return null;
    return [cx + px / pz * F, cy - py / pz * F, pz];
  }
  function groundAt(sx, sy) {
    let o, d;
    if (V.ortho) { const a = (sx - cx) / So, b = -(sy - cy) / So; o = [B.eye[0] + B.r[0] * a + B.u[0] * b, B.eye[1] + B.r[1] * a + B.u[1] * b, B.eye[2] + B.r[2] * a + B.u[2] * b]; d = B.f; }
    else { const a = (sx - cx) / F, b = -(sy - cy) / F; d = norm([B.f[0] + B.r[0] * a + B.u[0] * b, B.f[1] + B.r[1] * a + B.u[1] * b, B.f[2] + B.r[2] * a + B.u[2] * b]); o = B.eye; }
    if (Math.abs(d[2]) < 1e-4) return null; const t = -o[2] / d[2]; if (t < 0) return null;
    return [o[0] + d[0] * t, o[1] + d[1] * t];
  }
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  V.animateTo = (to, ms = 400) => {
    const from = { yaw: V.yaw, pitch: V.pitch, dist: V.dist, tx: V.tx, ty: V.ty, tz: V.tz };
    const dy = ((to.yaw == null ? V.yaw : to.yaw) - V.yaw + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    const full = { yaw: V.yaw + dy, pitch: to.pitch == null ? V.pitch : to.pitch, dist: to.dist == null ? V.dist : to.dist, tx: to.tx == null ? V.tx : to.tx, ty: to.ty == null ? V.ty : to.ty, tz: to.tz == null ? V.tz : to.tz };
    if (!ms || TK.noAnim) { Object.assign(V, full); tween = null; needs = true; return; }
    tween = { from, to: full, t0: performance.now(), ms }; needs = true;
  };
  /* fit the camera to what matters: every mast in [a0, b0] and the ghost, base to top, with room for their chainage bubbles.
     A length-based estimate alone fails on wide canvases (at an oblique angle the nearest mast is pushed off by perspective),
     and centring on the ground midpoint leaves the pair lopsided on screen, so: shift the target until the projected box sits
     in the middle of the safe area, then take the closest distance at which everything fits. */
  function fitView(to, a0, b0) {
    const sv = { yaw: V.yaw, pitch: V.pitch, dist: V.dist, tx: V.tx, ty: V.ty, tz: V.tz }, sB = B, sSo = So;
    Object.assign(V, to); cx = W / 2; cy = H / 2; F = (H / 2) / Math.tan(FOV / 2);
    const pts = [];
    st.masts.forEach(m => { if (m.ch >= a0 - 1e-6 && m.ch <= b0 + 1e-6) { const p = pose(m); pts.push([p.bx, p.by, 0], [p.bx, p.by, MAST_H], [p.wx, p.wy, WIRE_Z]); } });
    if (st.ghost != null) { const g = pose(Object.assign({ side: "L", ss: "R", st: 0 }, st.ghostP), st.ghost); pts.push([g.bx, g.by, 0], [g.bx, g.by, MAST_H], [g.ax, g.ay, 0]); }
    const mL = 60, mR = 60, mT = 70, mB = 60, sx0 = (mL + W - mR) / 2, sy0 = (mT + H - mB) / 2;   // room for the bubbles above the masts and the HUD
    const set = d => { V.dist = d; B = basis(); So = F / d; };
    const box = () => { let a = 1e9, b = -1e9, c = 1e9, e = -1e9; for (const q of pts) { const r = pr(q[0], q[1], q[2]); if (!r) return null; a = Math.min(a, r[0]); b = Math.max(b, r[0]); c = Math.min(c, r[1]); e = Math.max(e, r[1]); } return [a, b, c, e]; };
    const fits = () => { const k = box(); return k && k[0] >= mL && k[1] <= W - mR && k[2] >= mT && k[3] <= H - mB; };
    const fit = () => { let d = Math.max(12, to.dist * 0.4); for (let n = 0; n < 60; n++) { set(d); if (fits()) break; d *= 1.06; } return d; };
    let d = to.dist;
    if (pts.length) for (let it = 0; it < 4; it++) {
      d = fit(); const k = box(); if (!k) break;
      const g = groundAt((k[0] + k[1]) / 2 + W / 2 - sx0, (k[2] + k[3]) / 2 + H / 2 - sy0);   // ground under the point that should move to the screen centre
      if (!g) break; V.tx = g[0]; V.ty = g[1];
    }
    if (pts.length) d = fit();
    const out = { tx: V.tx, ty: V.ty, dist: Math.min(4000, d) };
    Object.assign(V, sv); B = sB; So = sSo;
    return out;
  }
  V.frame = (ms = 450, home) => {
    const ori = home && opts.view ? { yaw: opts.view.yaw, pitch: opts.view.pitch } : {};
    if (!G) { V.animateTo(Object.assign({ tx: 0, ty: 0, tz: 2, dist: 90 }, ori), ms); return; }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const few = st.masts.length <= 3;
    let a0 = st.masts.length ? st.masts[0].ch : G.a, b0 = st.masts.length ? st.masts[st.masts.length - 1].ch : G.b;
    if (st.ghost != null) { a0 = Math.min(a0, st.ghost); b0 = Math.max(b0, st.ghost); }   // keep the not-yet-placed next mast in view
    const pad = few ? Math.max(8, (b0 - a0) * 0.25) : 25, a = a0 - pad, b = b0 + pad;
    for (let s = Math.max(G.a, a); s <= Math.min(G.b, b); s += 2) { const p = TK.at(s); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    const L = Math.max(Math.hypot(x1 - x0, y1 - y0), few ? 30 : 45), asp = W / H;
    let mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    if (few) { const pa = TK.at(Math.max(G.a, a0)), pb = TK.at(Math.min(G.b, b0)); mx = (pa.x + pb.x) / 2; my = (pa.y + pb.y) / 2; }   // centre on the mast-to-ghost midpoint, not the padded range (which drifts past the mast)
    /* home view with one existing mast and the ghost: a fixed, span-relative framing (opts.view.dist/along/off,
       captured at span opts.view.span), the same at any canvas width. along: fraction of the way from the existing mast to the ghost. */
    const ov = opts.view;
    if (home && few && ov && ov.dist && st.ghost != null && st.masts.length) {
      let ex = st.masts[0]; for (const m of st.masts) if (Math.abs(m.ch - st.ghost) < Math.abs(ex.ch - st.ghost)) ex = m;   // the mast the ghost is measured from
      const sp = Math.abs(st.ghost - ex.ch) || ov.span, p = TK.at(Math.max(G.a, Math.min(G.b, ex.ch + (st.ghost - ex.ch) * ov.along)));
      V.animateTo({ yaw: ov.yaw, pitch: ov.pitch, tx: p.x - Math.sin(p.th) * ov.off, ty: p.y + Math.cos(p.th) * ov.off, tz: 2, dist: ov.dist * Math.max(.6, sp / ov.span) }, ms);
      return;
    }
    const to = Object.assign({ tx: mx, ty: my, tz: 2, dist: Math.min(4000, Math.max(few ? 18 : 40, (few ? 0.55 : 1) * L * 1.12 / (2 * Math.tan(FOV / 2) * Math.min(asp, 1.6)))) }, ori);
    Object.assign(to, fitView(to, a0, b0));
    V.animateTo(to, ms);
  };
  V.ensureGhost = () => {
    if (!V.follow || st.ghost == null || !G || dragging) return; B = basis();
    const gp = pose(Object.assign({ side: "L", ss: "R", st: 0 }, st.ghostP), st.ghost), q = pr(gp.bx, gp.by, 0);
    if (!q || q[0] < 60 || q[0] > W - 60 || q[1] < 60 || q[1] > H - 60) V.frame(300);
  };
  V.reveal = id => {
    const m = TK.byId(id); if (!m || !G) return; const p = pose(m); B = basis(); const q = pr(p.bx, p.by, 0);
    if (!q || q[0] < 70 || q[0] > W - 70 || q[1] < 70 || q[1] > H - 70) V.animateTo({ tx: p.bx, ty: p.by }, 380);
  };
  V.onData = selOnly => {
    const n = st.masts.length;
    hint.style.display = n || st.range ? "none" : "";
    if (n) { const f = st.masts[0].ch, l = st.masts[n - 1].ch; stat.textContent = n + (n === 1 ? " mast" : " masts") + " · " + TK.fmtCh(f) + (n > 1 ? " → " + TK.fmtCh(l) + " · " + fm(l - f) + " m" : ""); stat.style.display = ""; }
    else stat.style.display = st.range ? "" : "none", st.range && (stat.textContent = "line " + TK.fmtCh(st.range.a) + " → " + TK.fmtCh(st.range.b));
    if (!selOnly && V.follow && !dragging) V.frame(350);
  };
  V.view = name => {
    const P = { top: [-Math.PI / 2, 1.553, true], front: [-Math.PI / 2, 0.02, false], back: [Math.PI / 2, 0.02, false], right: [0, 0.02, false], left: [Math.PI, 0.02, false], bottom: [-Math.PI / 2, -1.553, false] }[name];
    V.ortho = P[2]; bOrtho.classList.toggle("on", V.ortho); V.animateTo({ yaw: P[0], pitch: P[1] }, 450);
  };
  V.redraw = () => { needs = true; };
  bHome.onclick = () => { V.follow = true; V.frame(450, true); };
  bOrtho.onclick = () => { V.ortho = !V.ortho; bOrtho.classList.toggle("on", V.ortho); needs = true; };
  bLab.onclick = () => { V.labels = !V.labels; bLab.classList.toggle("on", V.labels); needs = true; };

  /* ---- drawing */
  const grow = (m, now) => { const t = Math.min(1, Math.max(0, (now - m.born) / 450)); const c = 1.4; return t >= 1 ? 1 : 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  function rr(x, y, w, hh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function tag(txt, x, y, o) {
    o = o || {};
    /* txt may be a list of parts [{ t, font, dy }] to mix fonts in one label (e.g. an italic l with a subscript i) */
    const parts = Array.isArray(txt) ? txt : null; let tw = 0;
    if (parts) parts.forEach(q => { ctx.font = q.font || "600 11px " + FONT; q.w = ctx.measureText(q.t).width; tw += q.w; });
    else { ctx.font = "600 11px " + FONT; tw = ctx.measureText(txt).width; }
    const w = tw + 12;
    ctx.save(); if (o.boxAlpha != null) ctx.globalAlpha = o.boxAlpha;   // box can be see-through while the text stays solid
    rr(x - w / 2, y - 9, w, 18, 7); ctx.fillStyle = o.bg || "rgba(255,255,255,.94)"; ctx.fill();
    if (!o.noBd) { ctx.strokeStyle = o.bd || C("--line"); ctx.lineWidth = 1; ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = o.fg || C("--ink"); ctx.textBaseline = "middle";
    if (parts) { ctx.textAlign = "left"; let px = x - tw / 2; parts.forEach(q => { ctx.font = q.font || "600 11px " + FONT; ctx.fillText(q.t, px, y + .5 + (q.dy || 0)); px += q.w; }); }
    else { ctx.textAlign = "center"; ctx.fillText(txt, x, y + .5); }
  }
  function poly(pts) { ctx.beginPath(); let pen = false; for (const q of pts) { if (!q) { pen = false; continue; } if (!pen) { ctx.moveTo(q[0], q[1]); pen = true; } else ctx.lineTo(q[0], q[1]); } }
  function seg3(a, b) { const p = pr(a[0], a[1], a[2]), q = pr(b[0], b[1], b[2]); if (p && q) { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); } }

  function draw(now) {
    B = basis(); cx = W / 2; cy = H / 2; F = (H / 2) / Math.tan(FOV / 2); So = F / V.dist;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = C("--canvas"); ctx.fillRect(0, 0, W, H);
    const ppm = V.ortho ? So : F / V.dist;
    /* ground grid */
    { const raw = 80 / ppm, steps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000], step = steps.find(s => s >= raw) || 2000, R = Math.min(3000, V.dist * 1.5 + 60);
      const gx0 = Math.floor((V.tx - R) / step) * step, gy0 = Math.floor((V.ty - R) / step) * step; ctx.lineWidth = 1; ctx.strokeStyle = C("--grid"); ctx.beginPath();
      for (let x = gx0; x <= V.tx + R; x += step) for (let k = 0; k < 8; k++) seg3([x, V.ty - R + k * R / 4, 0], [x, V.ty - R + (k + 1) * R / 4, 0]);
      for (let y = gy0; y <= V.ty + R; y += step) for (let k = 0; k < 8; k++) seg3([V.tx - R + k * R / 4, y, 0], [V.tx - R + (k + 1) * R / 4, y, 0]);
      ctx.stroke();
      ctx.fillStyle = C("--muted"); ctx.font = "11px " + FONT; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillText("grid " + step + " m", 16, H - 12 - 26 - (stat.style.display === "none" ? 0 : 6)); }
    hits = [];
    if (G) {
      /* ballast, rails, sleepers, axis */
      const n = G.n, stp = Math.max(1, Math.floor(n / 1500)), L1 = [], R1 = [], rl = [], rr_ = [], ax = [];
      for (let i = 0; i <= n; i += stp) { const th = G.T[i], nx = -Math.sin(th), ny = Math.cos(th), x = G.X[i], y = G.Y[i];
        L1.push(pr(x + nx * 2.1, y + ny * 2.1, 0)); R1.push(pr(x - nx * 2.1, y - ny * 2.1, 0));
        rl.push(pr(x + nx * GAUGE / 2, y + ny * GAUGE / 2, 0.02)); rr_.push(pr(x - nx * GAUGE / 2, y - ny * GAUGE / 2, 0.02)); ax.push(pr(x, y, 0.01)); }
      if (L1.every(Boolean) && R1.every(Boolean)) { ctx.beginPath(); L1.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); for (let i = R1.length - 1; i >= 0; i--) ctx.lineTo(R1[i][0], R1[i][1]); ctx.closePath(); ctx.fillStyle = "rgba(98,118,138,.10)"; ctx.fill(); }
      ctx.strokeStyle = "rgba(98,118,138,.28)"; ctx.lineWidth = 1; poly(L1); ctx.stroke(); poly(R1); ctx.stroke();
      if (ppm * 0.6 > 2.2) { ctx.strokeStyle = "rgba(98,118,138,.42)"; ctx.lineWidth = Math.min(3.2, Math.max(1, ppm * 0.22)); ctx.beginPath();
        for (let s = G.a; s < G.b; s += 0.6) { const p = TK.at(s), nx = -Math.sin(p.th), ny = Math.cos(p.th); seg3([p.x + nx * 1.3, p.y + ny * 1.3, 0.01], [p.x - nx * 1.3, p.y - ny * 1.3, 0.01]); } ctx.stroke(); }
      ctx.strokeStyle = "#56697c"; ctx.lineWidth = Math.min(2.6, Math.max(1.2, ppm * 0.09)); poly(rl); ctx.stroke(); poly(rr_); ctx.stroke();
      ctx.strokeStyle = "rgba(31,111,181,.5)"; ctx.lineWidth = 1; ctx.setLineDash([9, 5, 2, 5]); poly(ax); ctx.stroke(); ctx.setLineDash([]);

      /* masts */
      const M = st.masts, P = M.map(m => ({ m, p: pose(m), g: grow(m, now) }));
      if (M.length > 1) { const wp = P.map(o => pr(o.p.wx, o.p.wy, WIRE_Z)); ctx.strokeStyle = C("--wire"); ctx.lineWidth = 1.7; poly(wp); ctx.stroke(); }
      const ord = P.map(o => { const q = pr(o.p.bx, o.p.by, 0); return { o, d: q ? q[2] : 0 }; }).sort((a, b) => b.d - a.d);
      const lab = [];
      for (const { o } of ord) {
        const { m, p, g } = o, sel = m.id === st.sel, hov = m.id === st.hover, col = sel ? C("--accent") : hov ? "#2c9c9a" : "#33465a";
        const b0 = pr(p.bx, p.by, 0), top = pr(p.bx, p.by, MAST_H * g), arm0 = pr(p.bx, p.by, ARM_Z * g), arm1 = pr(p.wx, p.wy, WIRE_Z * Math.min(1, g));
        if (!b0 || !top) continue;
        ctx.strokeStyle = col; ctx.lineCap = "round";
        ctx.lineWidth = Math.min(5, Math.max(2.2, ppm * 0.2)) + (sel ? 1 : 0); ctx.beginPath(); ctx.moveTo(b0[0], b0[1]); ctx.lineTo(top[0], top[1]); ctx.stroke();
        if (arm0 && arm1) { ctx.lineWidth = Math.min(3, Math.max(1.5, ppm * 0.08)); ctx.beginPath(); ctx.moveTo(arm0[0], arm0[1]); ctx.lineTo(arm1[0], arm1[1]); ctx.stroke(); }
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(b0[0], b0[1], sel ? 5.5 : 4, 0, 7); ctx.fill();
        if (sel) { ctx.strokeStyle = C("--accent"); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(b0[0], b0[1], 10, 0, 7); ctx.stroke(); }
        if (arm1) { ctx.fillStyle = C("--wire"); ctx.beginPath(); ctx.arc(arm1[0], arm1[1], 2.6, 0, 7); ctx.fill(); }
        hits.push({ id: m.id, ax: b0[0], ay: b0[1], bx: top[0], by: top[1] }); lab.push({ m, x: top[0], y: top[1] - 12, sel, hov });
      }
      /* spans */
      for (let i = 0; i < M.length - 1; i++) {
        const a = P[i].p, b = P[i + 1].p, s = TK.span(i), pa = TK.at((M[i].ch + M[i + 1].ch) / 2), side = M[i].side === "L" ? -1 : 1;
        const q = pr(pa.x - Math.sin(pa.th) * 3.2 * side * -1 * -1, pa.y + Math.cos(pa.th) * 3.2 * side, 0.1), qa = pr(a.ax, a.ay, 0), qb = pr(b.ax, b.ay, 0);
        if (q && qa && qb && Math.hypot(qa[0] - qb[0], qa[1] - qb[1]) > 112 && V.labels) tag([{ t: "l", font: "italic 600 13px Georgia, 'Times New Roman', serif" }, { t: "i", font: "italic 600 9px Georgia, 'Times New Roman', serif", dy: 3 }, { t: " = " + fm(s.l) + " m" }], q[0], q[1], { fg: "#4a5d70", bg: "rgba(255,255,255,.82)", bd: "transparent" });
      }
      /* ghost */
      if (st.ghost != null && st.ghost >= G.a && st.ghost <= G.b) {
        const gp = pose(Object.assign({ side: "L", ss: "R", st: 0 }, st.ghostP), st.ghost), gb = pr(gp.bx, gp.by, 0), gt = pr(gp.bx, gp.by, MAST_H), ga = pr(gp.ax, gp.ay, WIRE_Z);
        if (gb && gt) { ctx.save(); ctx.globalAlpha = .5; ctx.strokeStyle = C("--accent"); ctx.lineWidth = 3; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(gb[0], gb[1]); ctx.lineTo(gt[0], gt[1]); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = C("--accent"); ctx.beginPath(); ctx.arc(gb[0], gb[1], 4.5, 0, 7); ctx.fill(); ctx.restore();
          let prev = null; for (const m of M) if (m.ch < st.ghost) prev = m;
          tag(TK.fmtCh(st.ghost) + (prev ? "  +" + fm(st.ghost - prev.ch) + " m" : ""), gt[0], gt[1] - 14, { bg: C("--accent"), fg: "#fff", boxAlpha: .5, noBd: true }); }
      }
      /* chainage labels, thinned */
      if (V.labels) { lab.sort((a, b) => a.x - b.x); let lastX = -1e9;
        for (const l of lab) { if (l.sel || l.hov || l.x - lastX > 74) { tag(TK.fmtCh(l.m.ch), l.x, l.y, l.sel ? { bg: C("--accent"), fg: "#fff", bd: C("--accent") } : null); if (!l.sel) lastX = l.x; } } }
    }
  }

  /* ---- view cube */
  const cc = cube.getContext("2d"), FACES = [];
  [[0, 1, "RIGHT", "right"], [0, -1, "LEFT", "left"], [1, 1, "BACK", "back"], [1, -1, "FRONT", "front"], [2, 1, "TOP", "top"], [2, -1, "BOTTOM", "bottom"]].filter(f => !(opts.noUnder && f[3] === "bottom")).forEach(([ax, s, label, view]) => {
    const o = [0, 1, 2].filter(i => i !== ax), vs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const v = [0, 0, 0]; v[ax] = s; v[o[0]] = a; v[o[1]] = b; return v; });
    const n = [0, 0, 0]; n[ax] = s; FACES.push({ n, vs, label, view });
  });
  function cubeProj(v) { const x = v[0] * B.r[0] + v[1] * B.r[1] + v[2] * B.r[2], y = v[0] * B.u[0] + v[1] * B.u[1] + v[2] * B.u[2], z = v[0] * B.f[0] + v[1] * B.f[1] + v[2] * B.f[2]; return [112 + x * 44, 112 - y * 44, z]; }
  let cubeVis = [];
  function drawCube() {
    cc.setTransform(1, 0, 0, 1, 0, 0); cc.clearRect(0, 0, 224, 224); cubeVis = [];
    const vis = FACES.map((f, i) => ({ f, i, pts: f.vs.map(cubeProj), d: f.vs.reduce((s, v) => s + cubeProj(v)[2], 0) / 4, vis: -(f.n[0] * B.f[0] + f.n[1] * B.f[1] + f.n[2] * B.f[2]) > 0.02 })).filter(o => o.vis).sort((a, b) => b.d - a.d);
    for (const o of vis) {
      cc.beginPath(); o.pts.forEach((p, k) => k ? cc.lineTo(p[0], p[1]) : cc.moveTo(p[0], p[1])); cc.closePath();
      cc.fillStyle = o.i === hoverFace ? "#cfe9e8" : (o.f.label === "TOP" ? "#f4f9fa" : "#ffffff"); cc.fill(); cc.strokeStyle = o.i === hoverFace ? C("--accent") : "#9fb0bf"; cc.lineWidth = 2; cc.stroke();
      const mx = o.pts.reduce((s, p) => s + p[0], 0) / 4, my = o.pts.reduce((s, p) => s + p[1], 0) / 4, w = Math.hypot(o.pts[1][0] - o.pts[0][0], o.pts[1][1] - o.pts[0][1]);
      cc.fillStyle = o.i === hoverFace ? C("--accent") : "#4a5d70"; cc.font = "700 " + Math.max(8.5, Math.min(18, w * 0.25)) + "px " + FONT; cc.textAlign = "center"; cc.textBaseline = "middle"; cc.fillText(o.f.label, mx, my);
      cubeVis.push(o);
    }
  }
  function faceAt(e) {
    const r = cube.getBoundingClientRect(), x = (e.clientX - r.left) * 224 / r.width, y = (e.clientY - r.top) * 224 / r.height;
    for (let k = cubeVis.length - 1; k >= 0; k--) { const p = cubeVis[k].pts; let inside = false; for (let i = 0, j = 3; i < 4; j = i++) { if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside; } if (inside) return cubeVis[k].i; }
    return -1;
  }
  let cd = null;
  cube.addEventListener("pointerdown", e => { try { cube.setPointerCapture(e.pointerId); } catch (_) {} cd = { x: e.clientX, y: e.clientY, moved: false }; });
  cube.addEventListener("pointermove", e => {
    if (cd) { const dx = e.clientX - cd.x, dy = e.clientY - cd.y; if (!cd.moved && Math.hypot(dx, dy) > 4) cd.moved = true; if (cd.moved) { orbit(dx, dy); cd.x = e.clientX; cd.y = e.clientY; } }
    else { const f = faceAt(e); if (f !== hoverFace) { hoverFace = f; needs = true; } }
  });
  cube.addEventListener("pointerup", e => { if (cd && !cd.moved) { const f = faceAt(e); if (f >= 0) { V.follow = false; V.view(FACES[f].view); } } cd = null; });
  cube.addEventListener("pointerleave", () => { if (hoverFace !== -1) { hoverFace = -1; needs = true; } });

  /* ---- mouse */
  function orbit(dx, dy) { if (opts.noUnder) { V.yaw -= dx * 0.008; V.pitch = Math.min(1.5, Math.max(0.02, V.pitch + dy * 0.006)); } else { V.yaw -= dx * 0.0072; V.pitch = Math.min(1.553, Math.max(-1.553, V.pitch + dy * 0.0072)); } tween = null; V.follow = false; needs = true; }
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function pick(x, y) {
    let best = null, bd = 12;
    for (const h_ of hits) { const vx = h_.bx - h_.ax, vy = h_.by - h_.ay, l2 = vx * vx + vy * vy || 1; let t = ((x - h_.ax) * vx + (y - h_.ay) * vy) / l2; t = Math.max(0, Math.min(1, t)); const d = Math.hypot(x - (h_.ax + vx * t), y - (h_.ay + vy * t)); if (d < bd) { bd = d; best = h_.id; } }
    return best;
  }
  const snapCh = s => { const q = st.snap || 1; return Math.round(s / q) * q; };
  function groundCh(p) { const g = groundAt(p.x, p.y); if (!g) return null; const n = TK.nearest(g[0], g[1]); if (!n || Math.abs(n.lat) > 12) return null; return Math.round(snapCh(n.s) * 10) / 10; }
  let pan0 = null, lastMid = 0;
  cv.addEventListener("auxclick", e => e.preventDefault());
  cv.addEventListener("contextmenu", e => e.preventDefault());
  cv.addEventListener("pointerdown", e => {
    if (opts.noUnder && e.button === 1) { e.preventDefault(); if (e.timeStamp - lastMid < 350) { V.follow = true; V.frame(450, true); down = null; return; } lastMid = e.timeStamp; }
    try { cv.setPointerCapture(e.pointerId); } catch (_) {} const p = pt(e); const id = pick(p.x, p.y);
    down = { x: p.x, y: p.y, lx: p.x, ly: p.y, btn: e.button, shift: e.shiftKey, moved: false, id: (e.button === 0 && id && opts.drag && st.tool === "select") ? id : null, hit: id };
    if (down.btn === 2 || down.btn === 1 || down.shift) { B = basis(); const g = groundAt(p.x, p.y); pan0 = g ? { tx: V.tx, ty: V.ty, g } : null; }
  });
  cv.addEventListener("pointermove", e => {
    const p = pt(e);
    if (!down) {
      const id = pick(p.x, p.y); if (id !== st.hover) { st.hover = id; needs = true; }
      cv.style.cursor = st.tool === "place" ? "crosshair" : id ? "pointer" : st.tool === "delete" ? "not-allowed" : "grab";
      if (st.tool === "place") { const ch = id ? null : groundCh(p); if (ch !== st.ghost) TK.setGhost(ch); }
      return;
    }
    const dx = p.x - down.lx, dy = p.y - down.ly; if (!down.moved && Math.hypot(p.x - down.x, p.y - down.y) > 4) down.moved = true;
    if (!down.moved) return; down.lx = p.x; down.ly = p.y;
    if (down.id) {
      dragging = true; const g = groundAt(p.x, p.y), m = TK.byId(down.id); if (!g || !m) return; const n = TK.nearest(g[0], g[1]); if (!n) return;
      const i = TK.idx(m.id), lo = i > 0 ? st.masts[i - 1].ch + 1 : 0, hi = i < st.masts.length - 1 ? st.masts[i + 1].ch - 1 : 1e9;
      const ch = Math.round(Math.min(hi, Math.max(lo, snapCh(n.s))) * 10) / 10; if (ch !== m.ch) TK.set(m.id, { ch }, "drag");
    } else if (down.btn === 2 || down.btn === 1 || down.shift) {
      if (pan0) { const sv = { tx: V.tx, ty: V.ty }; V.tx = pan0.tx; V.ty = pan0.ty; B = basis(); const g1 = groundAt(p.x, p.y); if (g1) { V.tx = pan0.tx + pan0.g[0] - g1[0]; V.ty = pan0.ty + pan0.g[1] - g1[1]; } else { V.tx = sv.tx; V.ty = sv.ty; } V.follow = false; tween = null; needs = true; }
    } else orbit(dx, dy);
  });
  cv.addEventListener("pointerup", e => {
    const p = pt(e), d = down; down = null; pan0 = null; dragging = false;
    if (!d || d.moved || d.btn !== 0) return;
    const id = pick(p.x, p.y);
    if (st.tool === "delete") { if (id) TK.remove(id); }
    else if (st.tool === "place") { if (id) TK.select(id); else { const ch = groundCh(p); if (ch != null && opts.onPlace) opts.onPlace(ch); } }
    else { TK.select(id || null); if (opts.onPick) opts.onPick(id || null, p); }
  });
  cv.addEventListener("pointerleave", () => { if (!down) { st.hover = null; if (st.ghost != null && st.tool === "place") st.ghost = null; needs = true; } });
  cv.addEventListener("dblclick", () => { V.follow = true; V.frame(400, true); });
  cv.addEventListener("wheel", e => { e.preventDefault(); V.dist = Math.min(6000, Math.max(8, V.dist * Math.exp(e.deltaY * 0.0012))); V.follow = false; tween = null; needs = true; }, { passive: false });

  /* screen positions (also used by the self-test harness) */
  V.canvas = cv; V.cube = cube; V.pick = pick; V.hitsN = () => hits.length; V.drawNow = () => { draw(performance.now()); drawCube(); };
  V.screenCh = ch => { B = basis(); const p = TK.at(ch), q = pr(p.x, p.y, 0); return q ? [q[0], q[1]] : null; };
  V.screenMast = id => { const m = TK.byId(id); if (!m) return null; B = basis(); const p = pose(m), q = pr(p.bx, p.by, 0); return q ? [q[0], q[1]] : null; };
  V.faceCenter = name => { const f = cubeVis.find(o => o.f.label === name); if (!f) return null; const r = cube.getBoundingClientRect(); return [f.pts.reduce((s, p) => s + p[0], 0) / 4 * r.width / 224, f.pts.reduce((s, p) => s + p[1], 0) / 4 * r.height / 224]; };

  /* ---- loop */
  function loop(now) {
    requestAnimationFrame(loop);
    let anim = false;
    if (tween) { const t = Math.min(1, (now - tween.t0) / tween.ms), k = ease(t); for (const key of ["yaw", "pitch", "dist", "tx", "ty", "tz"]) V[key] = tween.from[key] + (tween.to[key] - tween.from[key]) * k; if (t >= 1) tween = null; anim = true; }
    if (st.masts.some(m => now - m.born < 520)) anim = true;
    if (needs || anim) { needs = false; draw(now); drawCube(); }
  }
  requestAnimationFrame(loop);
  TK.view = V; V.onData(false);
  /* console helper: TK.cam() prints the current camera (paste it back to set a default view, e.g. view: { yaw, pitch }) */
  TK.cam = () => { const r = x => Math.round(x * 1000) / 1000, o = { yaw: r(((V.yaw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)), pitch: r(V.pitch), dist: r(V.dist), tx: r(V.tx), ty: r(V.ty), tz: r(V.tz), ortho: !!V.ortho, canvas: [Math.round(W), Math.round(H)] }; console.log(JSON.stringify(o)); return o; };
  { const m = location.hash.match(/view=(\w+)/); if (m) setTimeout(() => V.view(m[1]), 60); }
  return V;
};
})();
