// ============================================================ LD core v0.3: route / lines / supports, per-line spans + versines
// Route (KTM Tanjung Malim - Pelabuhan Klang) > Lines (Down Main, Up Main, ...) > Supports (masts).
//
// SIGN CONVENTION (convention A, see stagger-sign-convention.pdf): everything is "left or right when FACING INCREASING CHAINAGE".
//   side  +1 / -1   mast on the left / right of the track          (per line)
//   b, bs  mm >= 0, +1 / -1  stagger size and the side of the axis the wire lies on   (per line)
//   h, hd  mm >= 0, +1 / -1  versine of the span AFTER this mast and the side the track curves towards (per line)
//   lo     m or null        arc length of the span AFTER this mast on this line; null = follow the chainage difference
//   T      mm               track axis -> support face
// A mast is ONE physical object with ONE (reference) chainage, shared by every line it serves; spans and curvature belong to the line.
// SOURCE OF TRUTH: the track-axis arc length l and the versine h of each span (from the layout plan + chainage documents).
//   rendering / closure : exact circular arcs, R solved from h = R (1 - cos(l / 2R))
//   radial-force calc   : Kiessling's shortcut (arc used as the span, k = 8h / l^2). The exact (sine) form is kept for reference (LD.force(..., true)).
const LD = (() => {
  const lines = [
    { id: "DM", name: "Down Main", offset: 0,    color: "#1f6fb5" },
    { id: "UM", name: "Up Main",   offset: -4.2, color: "#12807f" },   // lateral offset of the track from the Down Main (m, + = left)
  ];
  const state = { masts: [], focus: { line: "DM", idx: 1 } };
  const subs = [];
  const km = c => "K " + (c / 1000).toFixed(3);
  const fmtCh = c => km(c);
  let uid = 0;
  const newId = () => "m" + (++uid) + Math.random().toString(36).slice(2, 5);

  // ---------------------------------------------------------------- sample data (illustrative; the Down Main equals the practice sheet of the stagger note)
  function seedMasts() {
    const dl = (side, b, bs, h, hd, T) => ({ side, b, bs, h, hd, lo: null, T });
    const D = [   // [chainage, side, stagger mm, stagger side, versine mm after, curve side, T_S mm]
      [33900, 1, 200, -1, 0, 0, 3000], [33960, 1, 200, 1, 150, 1, 3000], [34015, 1, 300, -1, 290, 1, 3000], [34063, -1, 150, 1, 200, 1, 2200],
      [34115, -1, 230, -1, 0, 0, 2200], [34165, -1, 230, -1, 180, -1, 2200], [34219, 1, 300, 1, 270, -1, 3000], [34265, 1, 100, -1, 0, 0, 3000]];
    const U = [   // Up Main: own masts on its right, the three shared masts between the tracks (left of the Up Main)
      [33905, -1, 200, 1, 3000], [33965, -1, 200, -1, 3000], [34020, -1, 300, 1, 3000], [34063, 1, 200, -1, 2000],
      [34115, 1, 200, 1, 2000], [34165, 1, 200, -1, 2000], [34222, -1, 250, 1, 3000], [34270, -1, 150, -1, 3000]];
    const byCh = new Map();
    const get = ch => { if (!byCh.has(ch)) byCh.set(ch, { id: newId(), ch, span: 0, mode: "typed", label: km(ch), lines: {} }); return byCh.get(ch); };
    D.forEach(r => { get(r[0]).lines.DM = dl(r[1], r[2], r[3], r[4], r[5], r[6]); });
    U.forEach(r => { get(r[0]).lines.UM = dl(r[1], r[2], r[3], 0, 0, r[4]); });
    const all = [...byCh.values()].sort((a, b) => a.ch - b.ch);
    all.forEach((m, i) => { m.span = i ? m.ch - all[i - 1].ch : 0; m.label = km(m.ch) + (m.lines.DM && m.lines.UM ? "" : m.lines.DM ? " D" : " U"); });
    // Up Main curvature from the Down Main's, at the offset of the track (outside of a left curve = larger radius)
    const dm = all.filter(m => m.lines.DM), um = all.filter(m => m.lines.UM);
    const kapAt = ch => { for (let k = 0; k < dm.length - 1; k++) if (ch >= dm[k].ch && ch < dm[k + 1].ch) { const d = dm[k].lines.DM, l = dm[k + 1].ch - dm[k].ch; return d.hd * 8 * d.h / 1000 / (l * l); } return 0; };
    um.forEach((m, k) => {
      const nx = um[k + 1]; if (!nx) return;
      const l = nx.ch - m.ch, kd = kapAt((m.ch + nx.ch) / 2), d = m.lines.UM;
      if (Math.abs(kd) < 1e-9) { d.h = 0; d.hd = 0; return; }
      const Rd = 1 / Math.abs(kd), Ru = kd > 0 ? Rd + 4.2 : Rd - 4.2;
      d.h = Math.round(l * l / (8 * Ru) * 1000); d.hd = kd > 0 ? 1 : -1;
    });
    um.find(m => m.ch === 34115).lines.UM.lo = 51;           // the plan can quote different arcs for the two tracks between the same masts
    um.find(m => m.ch === 34222).lines.UM.lo = 47;
    return all;
  }
  state.masts = seedMasts();

  // ---------------------------------------------------------------- chainage (typed, or follows from the previous mast)
  function resolve() {
    state.masts.forEach((m, i) => { m._ch = m.mode === "span" && i ? state.masts[i - 1]._ch + m.span : m.ch; });
    state.masts.forEach((m, i) => { m.span = i ? m._ch - state.masts[i - 1]._ch : 0; if (m.mode === "typed") m.ch = m._ch; });
  }
  const lineMasts = id => state.masts.filter(m => m.lines[id]);
  const lineOf = id => lines.find(l => l.id === id);

  // ---------------------------------------------------------------- spans: arc l and versine h of the span after mast m on line id
  function solveTheta(l, h) {                 // h = (l / theta)(1 - cos(theta / 2))  ->  theta = l / R, by fixed-point iteration (converges in a few steps)
    if (!(h > 0) || !(l > 0)) return 0;
    let th = 8 * h / l;
    for (let n = 0; n < 40; n++) { const g = th < 1e-6 ? 1 : 8 * (1 - Math.cos(th / 2)) / (th * th); const nt = 8 * h / l / g; if (Math.abs(nt - th) < 1e-14) { th = nt; break; } th = nt; }
    return th;
  }
  function span(m, id) {
    const ms = lineMasts(id), k = ms.indexOf(m), nx = ms[k + 1]; if (k < 0 || !nx) return null;
    const d = m.lines[id], l = d.lo != null ? d.lo : nx._ch - m._ch, h = (d.h || 0) / 1000, dir = h > 0 ? d.hd : 0;
    const th = solveTheta(l, h), R = th > 0 ? l / th : Infinity;
    return { l, h, dir, auto: d.lo == null, nx, kappa: dir * 8 * h / (l * l), theta: th, Rexact: R, Rshort: h > 0 ? l * l / (8 * h) : Infinity, chord: th > 0 ? 2 * R * Math.sin(th / 2) : l };
  }

  // ---------------------------------------------------------------- radial force at the i-th support of a line (convention A -> "towards the mast")
  const Hn = () => (typeof S !== "undefined" ? S.H : 10) * 1000;
  function force(id, idx, exact) {
    const ms = lineMasts(id); if (idx < 1 || idx > ms.length - 2) return null;
    const m = ms[idx], s = m.lines[id].side, y = j => { const d = ms[j].lines[id]; return d.bs * d.b / 1000; };
    const a = span(ms[idx - 1], id), b = span(m, id), H = Hn();
    if (!a || !b) return null;
    if (exact) {                              // exact (sine) form, kept for reference: chord and exact R from (l, h)
      const al1 = Math.atan((y(idx - 1) - y(idx)) / a.chord), al2 = Math.atan((y(idx + 1) - y(idx)) / b.chord);
      const stag = H * (Math.sin(al1) + Math.sin(al2)) * s, tot = H * (Math.sin(a.dir * a.theta / 2 + al1) + Math.sin(b.dir * b.theta / 2 + al2)) * s;
      return { stag, curve: tot - stag, F: tot };
    }
    const p = j => s * y(j);
    const stag = H * ((p(idx - 1) - p(idx)) / a.l + (p(idx + 1) - p(idx)) / b.l);
    const curve = H / 2 * s * (a.l * a.kappa + b.l * b.kappa);
    return { stag, curve, F: stag + curve };
  }

  // ---------------------------------------------------------------- geometry: exact circular arcs per line, tied together at the first shared mast
  let CLOS = new Map();
  function buildGeometry() {
    const G = {};
    for (const L of lines) {
      const ms = lineMasts(L.id), pose = [];
      let x = 0, y = 0, th = 0; pose.push({ x, y, th });
      for (let i = 0; i < ms.length - 1; i++) {
        const sp = span(ms[i], L.id), k = sp.dir ? sp.dir / sp.Rexact : 0, n = Math.max(1, Math.ceil(sp.l / 2)), ds = sp.l / n;
        for (let q = 0; q < n; q++) { x += ds * Math.cos(th + k * ds / 2); y += ds * Math.sin(th + k * ds / 2); th += k * ds; }
        pose.push({ x, y, th });
      }
      G[L.id] = { ms, pose };
    }
    const mp = (L, i) => { const q = G[L.id].pose[i], d = G[L.id].ms[i].lines[L.id], t = d.T / 1000 * d.side; return { x: q.x - Math.sin(q.th) * t, y: q.y + Math.cos(q.th) * t, th: q.th }; };
    const anchor = state.masts.find(m => Object.keys(m.lines).length > 1);
    if (anchor) {                              // rigid-move every other line so that its mast point and heading match the first line's at the anchor
      const ids = Object.keys(anchor.lines), ref = lineOf(ids[0]), rp = mp(ref, G[ref.id].ms.indexOf(anchor));
      ids.slice(1).forEach(id => {
        const L = lineOf(id), g = G[id], ap = mp(L, g.ms.indexOf(anchor)), dth = rp.th - ap.th, c = Math.cos(dth), s = Math.sin(dth);
        g.pose = g.pose.map(q => ({ x: c * q.x - s * q.y, y: s * q.x + c * q.y, th: q.th + dth }));
        const bp = mp(L, g.ms.indexOf(anchor)), dx = rp.x - bp.x, dy = rp.y - bp.y;
        g.pose = g.pose.map(q => ({ x: q.x + dx, y: q.y + dy, th: q.th }));
      });
    }
    CLOS = new Map();
    state.masts.forEach(m => {
      const ids = Object.keys(m.lines); if (ids.length < 2) return;
      const pts = ids.map(id => mp(lineOf(id), G[id].ms.indexOf(m)));
      let worst = 0; for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) worst = Math.max(worst, Math.hypot(pts[a].x - pts[b].x, pts[a].y - pts[b].y));
      CLOS.set(m, worst);
    });
  }
  const closure = m => CLOS.has(m) ? CLOS.get(m) : null;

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
  // The playground keeps stagger RIGHT-positive (b_toy = -y_left) and curvature LEFT-positive, with its own mast side sd per support.
  let first = true;
  function push() {
    const f = focusMasts(); if (!f || typeof S === "undefined") return;
    const L = state.focus.line, [a, b, c] = f, da = a.lines[L], db = b.lines[L], dc = c.lines[L], sa = span(a, L), sb = span(b, L);
    if (first) { S.H = 10; first = false; }
    const y = d => d.bs * d.b / 1000;
    Object.assign(S, {
      mode: "h", link: false, linkL: false,
      li: sa.l, lp: sb.l, hi: sa.dir * sa.h, hp: sb.dir * sb.h,
      bm: -y(da), bi: -y(db), bp: -y(dc), TSm: da.T, TS: db.T, TSp: dc.T, sd: [da.side, db.side, dc.side],
    });
    if (typeof update === "function") update();
  }
  function notify() { subs.forEach(fn => fn()); }
  function changed() { resolve(); buildGeometry(); state.focus.idx = clampIdx(state.focus.line, state.focus.idx); push(); notify(); }
  const on = fn => subs.push(fn);

  // ---------------------------------------------------------------- edits
  function setCh(m, v) { m.mode = "typed"; m.ch = v; changed(); }
  function setSpan(m, v) { if (state.masts.indexOf(m) === 0) return; m.mode = "span"; m.span = v; changed(); }   // chainage step from the previous mast (route level)
  function setField(m, line, k, v) { m.lines[line][k] = v; changed(); }
  function toggleLine(m, id) {
    if (m.lines[id]) { if (Object.keys(m.lines).length > 1) delete m.lines[id]; }
    else m.lines[id] = { side: 1, b: 0, bs: 1, h: 0, hd: 0, lo: null, T: 3000 };
    changed();
  }
  function insertAfter(m, line) {                                       // new mast half-way to the next one on this line; the span is split (versine scales with l^2)
    const ms = lineMasts(line), k = ms.indexOf(m), nx = ms[k + 1], d = m.lines[line];
    const ch = Math.round(nx ? (m._ch + nx._ch) / 2 : m._ch + 50), sp = nx ? span(m, line) : null;
    const half = sp ? sp.l / 2 : null, h2 = nx ? Math.round(d.h / 4) : d.h;
    const nm = { id: newId(), label: fmtCh(ch), ch, span: 0, mode: "typed", lines: { [line]: { side: d.side, b: d.b, bs: -d.bs, h: h2, hd: d.hd, lo: sp && d.lo != null ? half : null, T: d.T } } };
    if (nx) { d.h = h2; if (d.lo != null) d.lo = half; }
    state.masts.splice(state.masts.indexOf(m) + 1, 0, nm); changed(); return nm;
  }
  function removeMast(m) {
    if (state.masts.length <= 4) return;
    for (const id of Object.keys(m.lines)) {                             // merge the two spans on each line it served
      const ms = lineMasts(id), k = ms.indexOf(m), pv = ms[k - 1], nx = ms[k + 1];
      if (pv && nx) { const sp = span(pv, id), sn = span(m, id); if (pv.lines[id].lo != null || m.lines[id].lo != null) pv.lines[id].lo = sp.l + sn.l; const lt = sp.l + sn.l, kap = (sp.kappa * sp.l + sn.kappa * sn.l) / lt; pv.lines[id].h = Math.round(Math.abs(kap) * lt * lt / 8 * 1000); pv.lines[id].hd = kap >= 0 ? 1 : -1; }
    }
    state.masts.splice(state.masts.indexOf(m), 1); changed();
  }

  resolve(); buildGeometry();
  return { lines, state, lineOf, lineMasts, focusMasts, setFocus, go, goMast, setCh, setSpan, setField, toggleLine, insertAfter, removeMast,
           changed, notify, on, push, resolve, fmtCh, clampIdx, span, force, closure, solveTheta };
})();
