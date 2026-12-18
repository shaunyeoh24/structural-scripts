/* Prototype 4 — Zones: describe stretches of line by rules (from, to, span, stagger pattern, curve); masts are generated. */
(function () {
const { h, $, fmtCh, parseCh, fm, state: st } = TK;
TK.header();
const body = $("#pbody"), foot = $("#pfoot");
const mkZone = from => ({ a: from, b: null, l: 55, fit: "even", side: "L", zz: false, zmm: 350, zs: "R", cv: 0, h: 393 });
let Z = [mkZone(null)];
const keyIds = new Map();      // "zone:k" -> mast object (keeps ids and spawn animation stable between regenerations)

const list = h("div", { class: "col" }), selro = h("div", { class: "selro" });
const addB = h("button", { class: "addz", type: "button", onclick: () => { const last = Z[Z.length - 1]; Z.push(mkZone(last.b != null ? last.b : null)); draw(); gen(); } }, "+ Add a zone");
body.append(h("div", { class: "lab" }, "Zones — describe the line one stretch at a time"), list, addB, selro);
foot.append(h("button", { class: "btn sm", onclick: () => TK.undo() }, "↶ Undo"), h("button", { class: "btn sm", onclick: () => TK.redo() }, "↷ Redo"), h("span", { class: "sp" }), h("button", { class: "btn sm ghost", onclick: () => loadSample() }, "Load sample"), h("button", { class: "btn sm ghost", onclick: () => { Z = [mkZone(null)]; keyIds.clear(); draw(); TK.clear(); } }, "Clear"));
const view = TK.mount($("#view"), { drag: false, hint: "<b>Describe a zone</b>Give a stretch (from → to) and a typical span. The masts are generated for you — add more zones for different spans, curves or stagger patterns." });

function counts(z) {
  if (z.a == null || z.b == null || !(z.l > 0) || z.b <= z.a) return null;
  const len = z.b - z.a; let n = z.fit === "even" ? Math.max(1, Math.ceil(len / z.l - 1e-9)) : Math.floor(len / z.l + 1e-9);
  if (n < 1) return null; const sp = z.fit === "even" ? len / n : z.l; return { n, sp, len };
}
function gen() {
  const out = new Map(), old = new Map(keyIds); keyIds.clear();
  Z.forEach((z, zi) => {
    const c = counts(z); if (!c) return;
    for (let k = 0; k <= c.n; k++) {
      const ch = Math.round((z.a + k * c.sp) * 10) / 10, key = zi + ":" + k, last = k === c.n;
      const props = { side: z.side, st: z.zz ? z.zmm : 0, ss: z.zz ? (k % 2 ? (z.zs === "R" ? "L" : "R") : z.zs) : "R", cv: !last && z.cv ? z.cv : 0, h: !last && z.cv ? z.h : 0 };
      const ex = old.get(key); const m = ex ? Object.assign(ex, { ch }, props) : TK.newMast(ch, props);
      out.set(Math.round(ch * 10), { m, key });          // a later zone replaces a shared boundary mast
    }
  });
  const ms = [...out.values()].sort((x, y) => x.m.ch - y.m.ch).map(o => { keyIds.set(o.key, o.m); return o.m; });
  TK.replaceMasts(ms, "zones");
  summary();
}
function summary() {
  const m = TK.byId(st.sel);
  selro.innerHTML = m ? "<b>" + fmtCh(m.ch) + "</b> · mast " + (TK.idx(m.id) + 1) + " of " + st.masts.length + (TK.span(TK.idx(m.id)) ? " · span after <b>" + fm(TK.span(TK.idx(m.id)).l) + " m</b>" : "") + (m.st ? " · stagger <b>" + m.st + " " + m.ss + "</b>" : "") + (m.cv ? " · curve <b>" + m.cv + "</b>, h " + m.h : "") : "Click a mast in the view to read its values. Masts here are generated — change the zone rules to change them.";
}
function draw() {
  list.innerHTML = "";
  Z.forEach((z, zi) => {
    const fromI = h("input", { class: "txt", placeholder: "K 30.000", spellcheck: "false", value: z.a != null ? fmtCh(z.a) : "" }), toI = h("input", { class: "txt", placeholder: "K 30.280", spellcheck: "false", value: z.b != null ? fmtCh(z.b) : "" });
    const upd = (key, I) => () => { const v = parseCh(I.value); z[key] = isFinite(v) ? v : null; gen(); meta(); };
    fromI.addEventListener("input", upd("a", fromI)); toI.addEventListener("input", upd("b", toI));
    fromI.addEventListener("blur", () => { if (z.a != null) fromI.value = fmtCh(z.a); }); toI.addEventListener("blur", () => { if (z.b != null) toI.value = fmtCh(z.b); });
    const lN = TK.numBox({ min: 5, max: 120, step: 1, unit: "m" }, v => { z.l = v; gen(); meta(); }); lN.set(z.l);
    const fit = TK.seg([["even", "Fit evenly"], ["exact", "Exactly"]], z.fit, v => { z.fit = v; gen(); meta(); });
    const side = TK.seg([["L", "Left"], ["R", "Right"]], z.side, v => { z.side = v; gen(); });
    const zz = TK.seg([[0, "None"], [1, "Zigzag"]], z.zz ? 1 : 0, v => { z.zz = !!+v; zmm.style.display = zs.style.display = z.zz ? "" : "none"; gen(); });
    const zmm = TK.numBox({ min: 0, max: 600, step: 10, unit: "mm" }, v => { z.zmm = v; gen(); }); zmm.set(z.zmm);
    const zs = h("span", { style: "display:contents" }, h("span", { class: "to" }, "first on"), TK.seg([["R", "Right"], ["L", "Left"]], z.zs, v => { z.zs = v; gen(); }));
    zmm.style.display = zs.style.display = z.zz ? "" : "none";
    const cv = TK.seg([[0, "Straight"], ["L", "Left"], ["R", "Right"]], z.cv || 0, v => { z.cv = v; hN.style.display = v ? "" : "none"; gen(); });
    const hN = TK.numBox({ min: 5, max: 2000, step: 5, unit: "mm" }, v => { z.h = v; gen(); }); hN.set(z.h); hN.style.display = z.cv ? "" : "none";
    const sumEl = h("div", { class: "zs" }), err = h("div", { class: "zerr" }), dots = h("div", { class: "dots" });
    function meta() {
      const c = counts(z); sumEl.innerHTML = c ? "<b>" + c.n + "</b> spans × <b>" + fm(c.sp, 2) + " m</b> · <b>" + (c.n + 1) + "</b> masts" : "set from, to and span";
      err.textContent = z.a != null && z.b != null && z.b <= z.a ? "“To” must be after “From”." : (c && z.fit === "exact" && c.len - c.n * c.sp > 0.5 ? "Exact spans leave " + fm(c.len - c.n * c.sp) + " m at the end — the last mast stops short of K to." : "");
      dots.innerHTML = ""; if (c) for (let k = 0; k <= c.n && k < 60; k++) { dots.append(h("i", { class: "m" })); if (k < c.n && k < 59) dots.append(h("i", { style: "width:" + Math.max(6, Math.min(26, c.sp / 3)) + "px" })); }
    }
    list.append(h("div", { class: "zone" },
      h("div", { class: "zhead" }, h("span", { class: "zn" }, zi + 1), h("span", { class: "zs" }, sumEl), Z.length > 1 ? h("button", { class: "btn sm ghost", title: "Remove zone", onclick: () => { Z.splice(zi, 1); keyIds.clear(); draw(); gen(); } }, "×") : null),
      h("div", { class: "zbody" },
        h("div", { class: "zr" }, h("span", null, "Stretch"), h("div", null, fromI, h("span", { class: "to" }, "→"), toI)),
        h("div", { class: "zr" }, h("span", null, "Span up to"), h("div", null, lN, fit)),
        h("div", { class: "zr" }, h("span", null, "Mast on"), h("div", null, side)),
        h("div", { class: "zr" }, h("span", null, "Stagger"), h("div", null, zz, zmm, zs)),
        h("div", { class: "zr" }, h("span", null, "Track"), h("div", null, cv, hN, h("span", { class: "to" }, "versine"))),
      ), err, dots));
    meta();
  });
}
function loadSample() {
  Z = [Object.assign(mkZone(30000), { b: 30112, l: 28, cv: "L", h: 393, zz: true, zs: "R" }), Object.assign(mkZone(30112), { b: 30336, l: 56, side: "L", cv: "L", h: 1570, zz: true, zs: "L", zmm: 300 }), Object.assign(mkZone(30336), { b: 30520, l: 46, cv: 0, zz: true })];
  keyIds.clear(); draw(); gen(); view.frame(0);
}
TK.on(selOnly => { if (selOnly) summary(); });
draw(); summary();
if (/sample/.test(location.hash)) loadSample();
})();
