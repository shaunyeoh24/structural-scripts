/* Prototype 3 — Hotbar: build the line one mast at a time with span presets, ghost preview and hotkeys (city-builder style). */
(function () {
const { h, $, fmtCh, parseCh, fm, state: st } = TK;
TK.header();
const body = $("#pbody"), foot = $("#pfoot");
const slots = [30, 45, 55, 60, 65, 70]; let active = 2, dir = 1, rep = 4, cur = slots[active];

/* -------- start card (shown until the first mast exists) */
const startI = h("input", { class: "txt big", placeholder: "K 30.000", spellcheck: "false", autofocus: true });
const startB = h("button", { class: "place", type: "button", onclick: () => start() }, "Place the first mast ", h("span", { class: "kbd", style: "color:var(--ink)" }, "Enter"));
const startCard = h("div", { class: "start" }, h("div", { class: "lab" }, "Where does the line start?"), startI, startB, h("div", { class: "fb", style: "font-size:12.5px;color:var(--muted)" }, "Chainage of the first mast. After that, every mast is placed relative to the last one — pick a span and place."));
function start() { const c = parseCh(startI.value); if (!isFinite(c)) return TK.toast("Enter a chainage, e.g. 30.000"); const id = TK.add(c); if (id) { TK.select(id); startI.value = ""; } }
startI.addEventListener("keydown", e => { if (e.key === "Enter") start(); });

/* -------- build card */
const kEl = h("div", { class: "k" }), subEl = h("div", { class: "sub" });
const big = h("div", { class: "big", title: "Drag sideways to scrub · scroll to nudge" });
const bigNum = h("span"); big.append(bigNum, h("small", null, "m"));
const minus = h("button", { class: "rb", type: "button", onclick: () => nudge(-1) }, "−"), plus = h("button", { class: "rb", type: "button", onclick: () => nudge(1) }, "+");
const placeB = h("button", { class: "place", type: "button", onclick: () => place() }, "Place mast", h("span", { class: "kbd", style: "color:var(--ink)" }, "Space"));
const buildCard = h("div", { class: "nextc" }, h("div", { class: "lab" }, "Next mast"), kEl, subEl, h("div", { class: "spanrow" }, minus, big, plus), placeB);
const dirSeg = TK.seg([[1, "Forward"], [-1, "Backward"]], 1, v => { dir = v; ghost(); });
const repN = TK.numBox({ min: 2, max: 40, step: 1, unit: "masts" }, v => { rep = v; });
repN.set(rep);
const repB = h("button", { class: "btn", type: "button", onclick: () => place(rep) }, "Place ×", h("span", { id: "rn" }, rep), " ", h("span", { class: "kbd" }, "R"));
repN.input.addEventListener("change", () => { $("#rn").textContent = rep; });
const hotbar = h("div", { class: "hotbar" });
const strip = h("div", { class: "strip" });
const insp = TK.inspector();
const build = h("div", { style: "display:flex;flex-direction:column;gap:14px" },
  buildCard,
  h("div", null, h("div", { class: "lab", style: "margin-bottom:6px" }, "Span hotbar — press 1–6 to place instantly"), hotbar, h("div", { style: "font-size:11.5px;color:var(--muted);margin-top:6px" }, "Double-click a slot to change its length. Scroll over the hotbar to nudge the active span.")),
  h("div", { class: "dirs" }, h("span", { class: "lab" }, "Direction"), dirSeg), h("div", { class: "dirs" }, h("span", { class: "lab" }, "Repeat"), repN, h("span", { style: "flex:1" }), repB),
  h("div", null, h("div", { class: "lab", style: "margin-bottom:6px" }, "Placed"), strip));
body.append(startCard, build, h("details", { class: "sec" }, h("summary", null, "Refine selected mast ", h("span", { class: "chip" }, "optional")), h("div", { class: "sb" }, insp)));
foot.append(h("button", { class: "btn sm", onclick: () => TK.undo() }, "↶ Undo ", h("span", { class: "kbd" }, "⌫")), h("button", { class: "btn sm", onclick: () => TK.redo() }, "↷ Redo"), h("span", { class: "sp" }), h("button", { class: "btn sm ghost", onclick: () => TK.sample() }, "Load sample"), h("button", { class: "btn sm ghost", onclick: () => TK.clear() }, "Clear"));
const view = TK.mount($("#view"), { drag: true, hint: "<b>Place the first mast</b>Type where the line starts on the left. Then pick a span and place masts one after another — a ghost previews the next one." });

/* -------- logic */
const edge = () => dir > 0 ? st.masts[st.masts.length - 1] : st.masts[0];
const nextCh = () => { const e = edge(); return e ? Math.round((e.ch + dir * cur) * 10) / 10 : null; };
function ghost() { const c = nextCh(); TK.setGhost(c != null && c >= 0 ? c : null); }
function place(n = 1) {
  if (!st.masts.length) return start();
  let id = null; const chs = []; let c = edge().ch;
  for (let k = 0; k < n; k++) { c = Math.round((c + dir * cur) * 10) / 10; chs.push(c); }
  if (chs.some(x => x < 0)) return TK.toast("That would pass K 0.000");
  const ids = TK.addMany(chs); if (ids.length) TK.select(ids[dir > 0 ? ids.length - 1 : 0]);
}
function setActive(i) { active = i; cur = slots[i]; paint(); ghost(); }
function nudge(d) { slots[active] = Math.max(5, Math.min(120, Math.round((slots[active] + d) * 2) / 2)); cur = slots[active]; paint(); ghost(); }
function paint() {
  hotbar.innerHTML = "";
  slots.forEach((v, i) => {
    const s = h("div", { class: "slot" + (i === active ? " on" : ""), "data-i": i, onclick: () => setActive(i) }, h("span", { class: "key" }, i + 1), h("div", { class: "v" }, fm(v)), h("div", { class: "u" }, "m"));
    s.addEventListener("dblclick", () => { const inp = h("input", { value: fm(v), type: "number", step: .5 }); s.querySelector(".v").replaceWith(inp); inp.focus(); inp.select(); const done = () => { const x = +inp.value; if (x >= 5 && x <= 120) { slots[i] = x; if (i === active) cur = x; } paint(); ghost(); }; inp.addEventListener("blur", done); inp.addEventListener("keydown", e => { if (e.key === "Enter") inp.blur(); }); });
    hotbar.append(s);
  });
  bigNum.textContent = fm(cur);
}
hotbar.addEventListener("wheel", e => { e.preventDefault(); nudge(e.deltaY < 0 ? 1 : -1); }, { passive: false });
{ let d = null; big.addEventListener("pointerdown", e => { d = { x: e.clientX, v: slots[active] }; big.classList.add("drag"); big.setPointerCapture(e.pointerId); });
  big.addEventListener("pointermove", e => { if (!d) return; slots[active] = Math.max(5, Math.min(120, Math.round(d.v + (e.clientX - d.x) / 5))); cur = slots[active]; paint(); ghost(); });
  big.addEventListener("pointerup", () => { d = null; big.classList.remove("drag"); }); }
big.addEventListener("wheel", e => { e.preventDefault(); nudge(e.deltaY < 0 ? 1 : -1); }, { passive: false });

window.addEventListener("keydown", e => {
  const t = e.target; if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
  if (/^[1-6]$/.test(e.key) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); if (!st.masts.length) return; setActive(+e.key - 1); place(); const sl = hotbar.children[+e.key - 1]; if (sl) { sl.classList.add("flash"); setTimeout(() => sl.classList.remove("flash"), 300); } }
  else if (e.key === " " || e.key === "Enter") { e.preventDefault(); place(); }
  else if (e.key.toLowerCase() === "r" && !e.ctrlKey) { e.preventDefault(); place(rep); }
  else if (e.key === "Backspace") { e.preventDefault(); TK.undo(); }
  else if (e.key === "ArrowUp" || e.key === "ArrowRight") { e.preventDefault(); nudge(1); }
  else if (e.key === "ArrowDown" || e.key === "ArrowLeft") { e.preventDefault(); nudge(-1); }
});

function render() {
  const has = st.masts.length > 0; startCard.style.display = has ? "none" : ""; build.style.display = has ? "" : "none";
  if (has) { const c = nextCh(); kEl.textContent = c != null && c >= 0 ? fmtCh(c) : "—"; const e = edge(); subEl.textContent = (dir > 0 ? "after " : "before ") + fmtCh(e.ch) + " · " + fm(cur) + " m span"; }
  placeB.firstChild.textContent = dir > 0 ? "Place mast" : "Place mast (backward)";
  strip.innerHTML = ""; st.masts.forEach(m => strip.append(h("div", { class: "pc" + (m.id === st.sel ? " on" : ""), onclick: () => TK.select(m.id) }, fmtCh(m.ch).slice(2))));
  const on = strip.querySelector(".on"); if (on) on.scrollIntoView({ inline: "nearest", block: "nearest" });
  insp.refresh(); ghost();
}
TK.on(render); paint(); render();
if (/sample/.test(location.hash)) TK.sample(); else if (/seq/.test(location.hash)) { TK.add(30000); place(); setActive(0); place(); setActive(3); place(rep); }
})();
