/* Prototype 5 — Viewport-first: pick a tool (Select / Place / Delete), click on the track in the 3D / plan view; outliner + inspector on the left. */
(function () {
const { h, $, fmtCh, parseCh, fm, state: st } = TK;
TK.header();
const body = $("#pbody"), foot = $("#pfoot"); body.classList.add("fit");
const ico = d => '<svg viewBox="0 0 24 24"><path d="' + d + '"/></svg>';
const TOOLS = [["select", "Select", "V", "M5 3l14 8-6 2-2 6z", "<b>Select</b> — click a mast to edit it; <b>drag</b> it along the track to move it (snaps to the grid below)."],
  ["place", "Place", "P", "M12 3v18M3 12h18", "<b>Place</b> — move over the track to see a ghost mast with its span, then <b>click</b> to drop it."],
  ["delete", "Delete", "X", "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13", "<b>Delete</b> — click a mast to remove it."]];
const toolEls = {}, thint = h("div", { class: "thint" });
const tools = h("div", { class: "tools" }, TOOLS.map(([id, lab, key, d]) => (toolEls[id] = h("button", { class: "tool" + (id === "delete" ? " del" : ""), type: "button", onclick: () => TK.setTool(id), html: ico(d) + "<b>" + lab + "</b><span class='kbd'>" + key + "</span>" }))));
const snapSeg = TK.seg([[0.1, "0.1"], [1, "1"], [5, "5"], [10, "10"]], 1, v => { st.snap = v; });
const fromI = h("input", { class: "txt", placeholder: "K 30.000", spellcheck: "false" }), toI = h("input", { class: "txt", placeholder: "K 30.400", spellcheck: "false" });
const extB = h("button", { class: "btn pri", type: "button", onclick: () => setExtent() }, "Create");
const ext = h("div", { class: "sec" }, h("div", { class: "sh" }, "Line extent ", h("span", { class: "chip" }, "the stretch you can click on")),
  h("div", { class: "sb" }, h("div", { class: "ext" }, h("label", null, "From", fromI), h("label", null, "To", toI), extB)));
const outl = h("div", { class: "outl" }), ohead = h("div", { class: "ohead" });
const insp = TK.inspector();
const outBox = h("div", { class: "grow col" }, ohead, outl);
body.append(h("div", null, h("div", { class: "lab", style: "margin-bottom:6px" }, "Tool"), tools, thint), h("div", { style: "display:flex;align-items:center;gap:10px" }, h("span", { class: "lab" }, "Snap (m)"), snapSeg), ext, outBox,
  h("details", { class: "sec" }, h("summary", null, "Refine selected mast ", h("span", { class: "chip" }, "optional")), h("div", { class: "sb" }, insp)));
foot.append(h("button", { class: "btn sm", onclick: () => TK.undo() }, "↶ Undo"), h("button", { class: "btn sm", onclick: () => TK.redo() }, "↷ Redo"), h("span", { class: "sp" }), h("button", { class: "btn sm ghost", onclick: () => { TK.sample(); TK.setRange(29960, 30360); } }, "Load sample"), h("button", { class: "btn sm ghost", onclick: () => TK.clear() }, "Clear"));
const view = TK.mount($("#view"), { drag: true, hint: "<b>Create the line first</b>Enter the chainage range you want to work on (From / To), press Create — then pick the Place tool and click along the track.",
  onPlace: ch => { const id = TK.add(ch); if (id) TK.select(id); } });

function setExtent() {
  const a = parseCh(fromI.value), b = parseCh(toI.value);
  if (!isFinite(a) || !isFinite(b) || b - a < 20) return TK.toast("Enter two chainages at least 20 m apart, e.g. 30.000 and 30.400");
  TK.setRange(a, b); view.follow = true; view.frame(0); TK.setTool("place");
}
[fromI, toI].forEach(i => i.addEventListener("keydown", e => { if (e.key === "Enter") setExtent(); }));
window.addEventListener("keydown", e => {
  if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.toLowerCase();
  if (k === "v") TK.setTool("select"); else if (k === "p") TK.setTool("place"); else if (k === "x") TK.setTool("delete"); else if (k === "escape") TK.setTool("select");
});

function renderOut() {
  const has = st.masts.length > 0 || st.range;
  ext.style.display = st.range || st.masts.length ? "none" : ""; outBox.style.display = has ? "" : "none";
  ohead.innerHTML = ""; ohead.append(h("span", { class: "lab" }, "Supports (" + st.masts.length + ")"), h("span", { class: "sp" }), st.range ? h("span", { class: "chip" }, fmtCh(st.range.a) + " → " + fmtCh(st.range.b)) : null, st.range ? h("button", { class: "btn sm ghost", onclick: () => { fromI.value = fmtCh(st.range.a); toI.value = fmtCh(st.range.b); TK.setRange(null); } }, "Change extent") : null);
  outl.innerHTML = "";
  if (!st.masts.length) outl.append(h("div", { class: "insp-empty", style: "padding:14px" }, "No masts yet. Pick the Place tool (P) and click on the track in the view."));
  st.masts.forEach((m, i) => {
    const sp = TK.span(i), chI = h("input", { value: fmtCh(m.ch), spellcheck: "false", "aria-label": "Chainage of mast " + (i + 1) });
    chI.addEventListener("change", () => { if (!TK.commitCh(m.id, chI.value)) chI.value = fmtCh(m.ch); }); chI.addEventListener("focus", () => { TK.select(m.id); setTimeout(() => chI.select(), 0); }); chI.addEventListener("keydown", e => { if (e.key === "Enter") chI.blur(); });
    outl.append(h("div", { class: "orow" + (m.id === st.sel ? " on" : ""), onclick: () => TK.select(m.id) },
      h("span", { class: "n" }, i + 1), chI, h("span", { class: "sp", title: "span to the next mast" }, sp ? fm(sp.l) + " m" : "—"),
      h("button", { class: "sd", title: "Mast side — click to flip", onclick: e => { e.stopPropagation(); TK.set(m.id, { side: m.side === "L" ? "R" : "L" }); } }, m.side),
      h("button", { class: "x", title: "Remove", onclick: e => { e.stopPropagation(); TK.remove(m.id); } }, "×")));
  });
  const on = outl.querySelector(".on"); if (on && document.activeElement.tagName !== "INPUT") on.scrollIntoView({ block: "nearest" });
}
function render(selOnly) {
  for (const id in toolEls) toolEls[id].classList.toggle("on", st.tool === id);
  thint.innerHTML = TOOLS.find(t => t[0] === st.tool)[4];
  if (!(selOnly && document.activeElement && document.activeElement.tagName === "INPUT")) renderOut(); insp.refresh();
}
TK.on(render); render();
if (/sample/.test(location.hash)) { TK.sample(); TK.setRange(29960, 30360); }
else if (/range/.test(location.hash)) { fromI.value = "30.000"; toI.value = "30.400"; setExtent(); [30.05, 30.12, 30.19].forEach(c => TK.add(c * 1000)); TK.setGhost(30250); }
})();
