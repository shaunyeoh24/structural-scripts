/* Prototype 1 — Console: type chainages and commands, live ghost preview, command log. */
(function () {
const { h, $, fmtCh, parseCh, fm, state: st } = TK;
TK.header();
const body = $("#pbody"), foot = $("#pfoot");
const inp = h("input", { id: "cmd", autocomplete: "off", spellcheck: "false", placeholder: "34.063   ·   +55   ·   +55 x6   ·   34.100 34.150 34.205", autofocus: true });
const go = h("button", { class: "go", type: "button", title: "Enter", html: "↵", onclick: () => run() });
const fb = h("div", { class: "fb" }), sug = h("div", { class: "sug" }), log = h("div", { class: "log" });
const insp = TK.inspector();
const hist = []; let hi = 0;

body.append(
  h("div", null, h("div", { class: "lab", style: "margin-bottom:6px" }, "Console"), h("div", { class: "cmd" }, h("span", { class: "pr" }, "K"), inp, go), fb),
  sug,
  h("div", { style: "display:flex;flex-direction:column;flex:1;min-height:0;gap:6px" }, h("div", { class: "lab" }, "Log"), log),
  h("details", { class: "sec" }, h("summary", null, "Refine selected mast ", h("span", { class: "chip" }, "optional")), h("div", { class: "sb" }, insp)),
  h("details", { class: "sec" }, h("summary", null, "Command reference"), h("div", { class: "sb help", html:
    "<code>34.063</code> add a mast at K 34.063 &nbsp; <code>34063</code> same, in metres<br>" +
    "<code>+55</code> next mast 55 m after the last &nbsp; <code>+55 x6</code> six more, 55 m apart<br>" +
    "<code>34.100 34.150</code> several at once<br>" +
    "<code>del 34.063</code> · <code>del last</code> · <code>del #3</code> remove<br>" +
    "<code>side R</code> · <code>stag 350 L</code> · <code>curve 393 L</code> · <code>curve off</code> — apply to the selected mast, add <code>all</code> for every mast<br>" +
    "<code>undo</code> <code>redo</code> <code>clear</code> <code>sample</code> &nbsp; ↑ ↓ recall earlier input" })));
foot.append(h("button", { class: "btn sm", onclick: () => TK.undo() }, "↶ Undo"), h("button", { class: "btn sm", onclick: () => TK.redo() }, "↷ Redo"), h("span", { class: "sp" }), h("button", { class: "btn sm ghost", onclick: () => TK.sample() }, "Load sample"), h("button", { class: "btn sm ghost", onclick: () => TK.clear() }, "Clear"));

const view = TK.mount($("#view"), { drag: true, hint: "<b>Type a chainage</b>Try <b style='display:inline;font-size:inherit'>34.063</b> and press Enter — the track and first mast spawn here. Then <b style='display:inline;font-size:inherit'>+55 x6</b>." });

/* ---------------------------------------------------------------- parser */
const sel = () => TK.byId(st.sel);
function target(all) { return all ? st.masts : (sel() ? [sel()] : []); }
function parse(text) {
  const toks = text.trim().split(/\s+/).filter(Boolean), res = { adds: [], cmd: null, err: null, note: "" };
  if (!toks.length) return res;
  const w = toks[0].toLowerCase(), all = toks[toks.length - 1].toLowerCase() === "all", rest = toks.slice(1).filter(t => t.toLowerCase() !== "all");
  if (["undo", "redo", "clear", "sample"].includes(w)) { res.cmd = { note: w, run: () => ({ undo: TK.undo, redo: TK.redo, clear: TK.clear, sample: TK.sample })[w]() }; return res; }
  if (w === "del" || w === "side" || w === "stag" || w === "curve") {
    if (w === "del") {
      const a = (rest[0] || "").toLowerCase(); let m = null;
      if (a === "last") m = st.masts[st.masts.length - 1]; else if (a === "first") m = st.masts[0]; else if (a === "sel" || a === "") m = sel();
      else if (a[0] === "#") m = st.masts[(+a.slice(1)) - 1]; else { const c = parseCh(a); m = st.masts.find(o => Math.abs(o.ch - c) < 0.6); }
      if (!m) { res.err = "no such mast"; return res; }
      res.cmd = { note: "remove <b>" + fmtCh(m.ch) + "</b>", run: () => TK.remove(m.id) }; return res;
    }
    const T = target(all); if (!T.length) { res.err = "select a mast first (click it in the view or the log), or end the command with “all”"; return res; }
    if (w === "side") { const v = (rest[0] || "").toUpperCase(); if (v !== "L" && v !== "R") { res.err = "side L or side R"; return res; }
      res.cmd = { note: "mast on the <b>" + (v === "L" ? "left" : "right") + "</b> for " + (all ? "all masts" : "<b>" + fmtCh(T[0].ch) + "</b>"), run: () => T.forEach(m => TK.set(m.id, { side: v })) }; return res; }
    if (w === "stag") { const n = +rest[0], v = (rest[1] || "").toUpperCase(); if (!(n >= 0)) { res.err = "stag <mm> [L|R]"; return res; }
      res.cmd = { note: "stagger <b>" + n + " mm</b>" + (v ? " on the " + (v === "L" ? "left" : "right") : "") + " for " + (all ? "all masts" : "<b>" + fmtCh(T[0].ch) + "</b>"), run: () => T.forEach(m => TK.set(m.id, v === "L" || v === "R" ? { st: n, ss: v } : { st: n })) }; return res; }
    if (w === "curve") { const off = (rest[0] || "").toLowerCase() === "off", n = +rest[0], v = (rest[1] || "").toUpperCase();
      if (!off && (!(n > 0) || (v !== "L" && v !== "R"))) { res.err = "curve <versine mm> L|R   or   curve off"; return res; }
      const TT = T.filter((m, i, a) => TK.span(TK.idx(m.id)));
      res.cmd = { note: off ? "straight track" : "curve <b>" + (v === "L" ? "left" : "right") + "</b>, versine <b>" + n + " mm</b>", run: () => TT.forEach(m => TK.set(m.id, off ? { cv: 0, h: 0 } : { cv: v, h: n })) }; return res; }
  }
  let cur = st.masts.length ? st.masts[st.masts.length - 1].ch : null;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    let m = t.match(/^\+(\d+(?:\.\d+)?)(?:x(\d+))?$/i);
    if (m) { let rep = m[2] ? +m[2] : 1; if (!m[2] && toks[i + 1] && /^x\d+$/i.test(toks[i + 1])) { rep = +toks[i + 1].slice(1); i++; }
      if (cur == null) { res.err = "enter the first chainage before using +span"; return res; }
      if (rep > 200) { res.err = "that is a lot of masts (max 200 per entry)"; return res; }
      for (let k = 0; k < rep; k++) { cur += +m[1]; res.adds.push({ ch: Math.round(cur * 10) / 10, rel: +m[1] }); } continue; }
    const v = parseCh(t); if (!isFinite(v)) { res.err = "“" + t + "” is not a chainage or command"; return res; }
    res.adds.push({ ch: v, rel: cur != null ? v - cur : null }); cur = v;
  }
  const bad = res.adds.filter(a => TK.clash(a.ch)); if (bad.length) res.err = fmtCh(bad[0].ch) + " is within 1 m of an existing mast";
  return res;
}
function feedback() {
  const r = parse(inp.value);
  if (!inp.value.trim()) { fb.className = "fb"; fb.innerHTML = st.masts.length ? "Next: <b>+" + fm(lastSpan() || 55) + "</b> adds a mast " + fm(lastSpan() || 55) + " m after <b>" + fmtCh(st.masts[st.masts.length - 1].ch) + "</b>." : "Start with the chainage of the first mast, e.g. <b>34.063</b>."; TK.setGhost(null); return r; }
  if (r.err) { fb.className = "fb err"; fb.textContent = "✕ " + r.err; TK.setGhost(null); return r; }
  fb.className = "fb";
  if (r.cmd) { fb.innerHTML = "<span class='ok'>↵</span> " + r.cmd.note; TK.setGhost(null); }
  else { const a = r.adds; fb.innerHTML = "<span class='ok'>↵</span> add <b>" + a.length + (a.length > 1 ? " masts" : " mast") + "</b>: " + a.slice(0, 4).map(x => fmtCh(x.ch)).join(", ") + (a.length > 4 ? " … " + fmtCh(a[a.length - 1].ch) : "") + (a.length > 1 || a[0].rel != null ? "<br>spans: " + a.slice(0, 6).map(x => x.rel != null ? fm(x.rel) : "–").join(", ") + (a.length > 6 ? " …" : "") + " m" : ""); TK.setGhost(a[a.length - 1].ch); }
  return r;
}
const lastSpan = () => { const n = st.masts.length; return n > 1 ? st.masts[n - 1].ch - st.masts[n - 2].ch : 0; };
function run(txt) {
  if (txt != null) inp.value = txt;
  const text = inp.value.trim(); if (!text) return;
  const r = feedback(); if (r.err) { inp.classList.add("shake"); return; }
  if (r.cmd) r.cmd.run(); else { const ids = TK.addMany(r.adds.map(a => a.ch)); if (ids.length) TK.select(ids[ids.length - 1]); }
  hist.push(text); hi = hist.length; inp.value = ""; TK.setGhost(null); feedback(); suggest();
}
function suggest() {
  sug.innerHTML = ""; const deltas = {}; for (let i = 1; i < st.masts.length; i++) { const d = Math.round((st.masts[i].ch - st.masts[i - 1].ch) * 10) / 10; deltas[d] = (deltas[d] || 0) + 1; }
  const top = Object.entries(deltas).sort((a, b) => b[1] - a[1]).slice(0, 4).map(e => +e[0]);
  const chips = st.masts.length ? top.map(d => ["+" + fm(d), "repeat span"]).concat([["+60 x5", "five at 60 m"]]) : [["34.063", "first mast"], ["30.000", "or any chainage"]];
  sug.append(h("span", { class: "lab" }, st.masts.length ? "Quick" : "Try"));
  chips.forEach(([t, d]) => sug.append(h("button", { type: "button", onclick: () => { inp.value = t + " "; inp.focus(); feedback(); } }, t, h("i", null, d))));
}
inp.addEventListener("input", feedback);
inp.addEventListener("keydown", e => {
  if (e.key === "Enter") { e.preventDefault(); run(); }
  else if (e.key === "ArrowUp" && hist.length) { e.preventDefault(); hi = Math.max(0, hi - 1); inp.value = hist[hi]; feedback(); }
  else if (e.key === "ArrowDown" && hist.length) { e.preventDefault(); hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ""; feedback(); }
  else if (e.key === "Escape") { inp.value = ""; feedback(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !inp.value) { e.preventDefault(); TK.undo(); }
});
inp.addEventListener("blur", () => TK.setGhost(null));

/* ---------------------------------------------------------------- log */
let seen = new Set();
function renderLog() {
  const keep = log.scrollTop, atEnd = log.scrollHeight - log.clientHeight - log.scrollTop < 30; log.innerHTML = "";
  st.masts.forEach((m, i) => {
    const d = i ? m.ch - st.masts[i - 1].ch : null, tags = [];
    if (m.side === "R") tags.push(h("span", { class: "chip" }, "mast R")); if (m.st) tags.push(h("span", { class: "chip" }, "stag " + m.st + (m.ss === "L" ? " L" : " R")));
    if (m.cv && m.h) tags.push(h("span", { class: "chip", style: "color:var(--curve)" }, "curve " + m.cv + " h" + m.h));
    const row = h("div", { class: "lrow" + (m.id === st.sel ? " on" : ""), style: seen.has(m.id) ? "animation:none" : "", onclick: () => TK.select(m.id) },
      h("span", { class: "n" }, i + 1), h("span", { class: "k" }, fmtCh(m.ch)), h("span", { class: "d" }, d != null ? "+" + fm(d) + " m" : "first"), h("span", { class: "tags" }, tags),
      h("button", { class: "x", title: "Remove", onclick: e => { e.stopPropagation(); TK.remove(m.id); } }, "×"));
    seen.add(m.id); log.append(row);
  });
  if (atEnd) log.scrollTop = log.scrollHeight; else log.scrollTop = keep;
  const on = log.querySelector(".on"); if (on) on.scrollIntoView({ block: "nearest" });
}
TK.on(() => { renderLog(); insp.refresh(); suggest(); if (document.activeElement === inp) feedback(); });
renderLog(); suggest(); feedback(); inp.focus();

const q = decodeURIComponent((location.hash.match(/#cmd=(.*)/) || [])[1] || "");
if (q) q.split(";").forEach(c => run(c.trim()));
else if (/sample/.test(location.hash)) TK.sample();
})();
