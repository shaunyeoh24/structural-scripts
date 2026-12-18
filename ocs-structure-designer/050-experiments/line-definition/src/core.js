// ============================================================ LD core: route / lines / supports
// Route (e.g. KTM Tanjung Malim - Pelabuhan Klang) > Lines (Down Main, Up Main, ...) > Supports (masts).
// A mast is ONE physical object with ONE chainage; it can serve several lines, and carries per-line values:
//   R  radius of the span AFTER this mast on that line, m (+ = turns left looking up-chainage, - = right, null = straight)
//   b  stagger, m (+ = left of the track axis)      T  track axis -> support face, mm      side  +1 left / -1 right of the track
// Chainage is either typed (mode "typed", mast.ch) or follows from the previous mast (mode "span", mast.span); resolve() fills mast._ch.
const LD = (() => {
  const lines = [
    { id: "DM", name: "Down Main", offset: 0,    color: "#1f6fb5" },
    { id: "UM", name: "Up Main",   offset: -4.2, color: "#12807f" },   // lateral offset of the track at the start of the section (m, + = left)
  ];
  const state = { masts: [], focus: { line: "DM", idx: 1 } };
  const subs = [];

  // ---------------------------------------------------------------- sample data: loosely traced from the Klang layout plan (illustrative, not as-built)
  // curvature profile of the Down Main: two left curves, linear ramps (spirals) at the ends
  const CURVES = [{ a: 33842, b: 33872, R: 445 }, { a: 34110, b: 34200, R: 400 }], RAMP = 20;
  function kappaProfile(ch, off) {
    let k = 0;
    for (const c of CURVES) {
      const R = c.R - off;                                              // a parallel line to the right (off < 0) has a larger radius on a left curve
      const up = Math.min(1, Math.max(0, (ch - c.a) / RAMP)), dn = Math.min(1, Math.max(0, (c.b - ch) / RAMP));
      k += Math.min(up, dn) / R;
    }
    return k;
  }
  function seedMasts() {
    const D = [33789, 33848, 33920, 33992, 34063, 34119, 34174, 34204, 34234, 34259, 34294, 34329];
    const U = [33832, 33862, 33892, 33947, 34007, 34063, 34119, 34174, 34205, 34234, 34259, 34266];
    const all = [...new Set([...D, ...U])].sort((a, b) => a - b);
    const km = c => "K " + (c / 1000).toFixed(3);
    const out = all.map(ch => {
      const d = D.includes(ch), u = U.includes(ch), m = { id: "m" + ch, ch, span: 0, mode: "typed", lines: {} };
      m.label = km(ch) + (d && u ? "" : d ? " D" : " U");
      if (d) m.lines.DM = { R: null, b: 0, T: d && u ? 2200 : 3000, side: d && u ? -1 : 1 };
      if (u) m.lines.UM = { R: null, b: 0, T: d && u ? 2000 : 3000, side: d && u ? 1 : -1 };
      return m;
    });
    out.forEach((m, i) => { m.span = i ? m.ch - out[i - 1].ch : 0; });
    for (const L of lines) {                                            // per-span radius from the profile, alternating stagger
      const ms = out.filter(m => m.lines[L.id]);
      ms.forEach((m, i) => {
        const nx = ms[i + 1], d = m.lines[L.id];
        d.b = i % 2 ? 0.2 : -0.2;
        if (!nx) return;
        let ks = 0, n = 40;
        for (let s = 0; s < n; s++) ks += kappaProfile(m.ch + (nx.ch - m.ch) * (s + 0.5) / n, L.offset) / n;
        d.R = Math.abs(ks) < 1 / 20000 ? null : Math.round(1 / ks / 5) * 5;
      });
    }
    return out;
  }
  state.masts = seedMasts();

  // ---------------------------------------------------------------- chainage
  function resolve() {
    state.masts.forEach((m, i) => { m._ch = m.mode === "span" && i ? state.masts[i - 1]._ch + m.span : m.ch; });
    state.masts.forEach((m, i) => { m.span = i ? m._ch - state.masts[i - 1]._ch : 0; if (m.mode === "typed") m.ch = m._ch; });
  }
  const lineMasts = id => state.masts.filter(m => m.lines[id]);
  const lineOf = id => lines.find(l => l.id === id);
  const fmtCh = c => "K " + (c / 1000).toFixed(3);

  // ---------------------------------------------------------------- geometry: circular arc per span, from the radius stored at the span's first mast
  const geo = {};
  function buildGeometry() {
    for (const L of lines) {
      const ms = lineMasts(L.id), pts = [];
      if (ms.length < 2) { geo[L.id] = { pts: [], ms }; continue; }
      let x = ms[0]._ch - 40, y = L.offset, th = 0;
      pts.push({ ch: x, x, y, th });
      const step = (to, kap) => {                                       // advance along chainage to `to` with constant curvature
        while (x < to - 1e-9) {
          const d = Math.min(2, to - x), t2 = th + kap * d;
          x += d * Math.cos(th + kap * d / 2); y += d * Math.sin(th + kap * d / 2); th = t2;
          pts.push({ ch: pts[pts.length - 1].ch + d, x, y, th });
        }
      };
      step(ms[0]._ch, 0);
      for (let i = 0; i < ms.length - 1; i++) { const R = ms[i].lines[L.id].R; step(ms[i + 1]._ch, R ? 1 / R : 0); }
      step(ms[ms.length - 1]._ch + 40, 0);
      geo[L.id] = { pts, ms };
    }
  }
  function posAt(id, ch) {                                              // track-axis point and heading at a chainage (interpolated)
    const p = geo[id] && geo[id].pts; if (!p || !p.length) return { x: ch, y: 0, th: 0 };
    let lo = 0, hi = p.length - 1;
    if (ch <= p[0].ch) return p[0]; if (ch >= p[hi].ch) return p[hi];
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (p[mid].ch <= ch) lo = mid; else hi = mid; }
    const t = (ch - p[lo].ch) / (p[hi].ch - p[lo].ch);
    return { x: p[lo].x + (p[hi].x - p[lo].x) * t, y: p[lo].y + (p[hi].y - p[lo].y) * t, th: p[lo].th + (p[hi].th - p[lo].th) * t };
  }
  function mastXY(m) {                                                  // where a mast stands: off its first line's track axis by T_S
    const id = Object.keys(m.lines)[0], d = m.lines[id], q = posAt(id, m._ch), t = d.T / 1000 * d.side;
    return { x: q.x - Math.sin(q.th) * t, y: q.y + Math.cos(q.th) * t, th: q.th, line: id };
  }

  // ---------------------------------------------------------------- focus: i-1, i, i+1 on one line
  const clampIdx = (id, idx) => Math.max(1, Math.min(lineMasts(id).length - 2, idx));
  function focusMasts() {
    const ms = lineMasts(state.focus.line), i = clampIdx(state.focus.line, state.focus.idx);
    return ms.length >= 3 ? [ms[i - 1], ms[i], ms[i + 1]] : null;
  }
  function setFocus(line, idx) {
    if (line !== state.focus.line) {                                    // keep the same place along the route when switching line
      const ch = (focusMasts() || [0, state.masts[0]])[1]._ch, ms = lineMasts(line);
      let best = 0; ms.forEach((m, k) => { if (Math.abs(m._ch - ch) < Math.abs(ms[best]._ch - ch)) best = k; });
      idx = best;
    }
    state.focus = { line, idx: clampIdx(line, idx) };
    push(); notify();
  }
  const go = d => setFocus(state.focus.line, state.focus.idx + d);
  const goMast = m => { const k = lineMasts(state.focus.line).indexOf(m); if (k >= 0) setFocus(state.focus.line, k); };

  // ---------------------------------------------------------------- feed the radial-force playground (its globals S and update())
  function push() {
    const f = focusMasts(); if (!f || typeof S === "undefined") return;
    const L = state.focus.line, [a, b, c] = f, da = a.lines[L], db = b.lines[L], dc = c.lines[L];
    Object.assign(S, {
      mode: "R", link: false, linkL: false,
      li: b._ch - a._ch, lp: c._ch - b._ch,
      Ri: da.R || 1e6, sti: !da.R, Rp: db.R || 1e6, stp: !db.R,
      bm: da.b, bi: db.b, bp: dc.b, TSm: da.T, TS: db.T, TSp: dc.T, sd: [da.side, db.side, dc.side],
    });
    if (typeof update === "function") update();
  }
  function notify() { subs.forEach(fn => fn()); }
  function changed() { resolve(); buildGeometry(); state.focus.idx = clampIdx(state.focus.line, state.focus.idx); push(); notify(); }
  const on = fn => subs.push(fn);

  // ---------------------------------------------------------------- edits
  function setCh(m, v) { m.mode = "typed"; m.ch = v; changed(); }
  function setSpan(m, v) { if (state.masts.indexOf(m) === 0) return; m.mode = "span"; m.span = v; changed(); }
  function setField(m, line, k, v) { m.lines[line][k] = v; changed(); }
  function toggleLine(m, id) {
    if (m.lines[id]) { if (Object.keys(m.lines).length > 1) delete m.lines[id]; }
    else m.lines[id] = { R: null, b: 0, T: 3000, side: 1 };
    changed();
  }
  function insertAfter(m, line) {                                       // new mast half-way to the next one on this line
    const ms = lineMasts(line), k = ms.indexOf(m), nx = ms[k + 1], ch = Math.round(nx ? (m._ch + nx._ch) / 2 : m._ch + 50);
    const d = m.lines[line], nm = { id: "m" + Math.random().toString(36).slice(2, 7), label: fmtCh(ch), ch, span: 0, mode: "typed", lines: { [line]: { R: d.R, b: -d.b, T: d.T, side: d.side } } };
    state.masts.splice(state.masts.indexOf(m) + 1, 0, nm); changed(); return nm;
  }
  function removeMast(m) { if (state.masts.length > 4) { state.masts.splice(state.masts.indexOf(m), 1); changed(); } }
  function replaceLineMasts(line, rows) {                               // used by the paste prototype: rows = [{ch, R, b, T, side}], matched by order
    const ms = lineMasts(line);
    rows.forEach((r, k) => {
      let m = ms[k];
      if (!m) { m = { id: "m" + Math.random().toString(36).slice(2, 7), label: fmtCh(r.ch), ch: r.ch, span: 0, mode: "typed", lines: {} }; state.masts.push(m); state.masts.sort((p, q) => p._ch - q._ch); }
      m.mode = "typed"; m.ch = r.ch; m.lines[line] = { R: r.R, b: r.b, T: r.T, side: r.side };
    });
    for (let k = ms.length - 1; k >= rows.length; k--) { if (Object.keys(ms[k].lines).length > 1) delete ms[k].lines[line]; else state.masts.splice(state.masts.indexOf(ms[k]), 1); }
    changed();
  }

  resolve(); buildGeometry();
  return { lines, state, lineOf, lineMasts, focusMasts, setFocus, go, goMast, setCh, setSpan, setField, toggleLine, insertAfter, removeMast, replaceLineMasts,
           changed, notify, on, push, resolve, posAt, mastXY, geo: () => geo, fmtCh, clampIdx };
})();
