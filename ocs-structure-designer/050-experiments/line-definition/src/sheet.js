// ============================================================ Spreadsheet page: all supports, all lines, one grid. Reached from the top navbar.
Shell.sheet = () => {
  const hd = document.querySelector("header"), spacer = hd.querySelector(".spacer");
  const nav = Shell.el("div", "pnav", `<button data-p="d" class="on">Designer</button><button data-p="s">Spreadsheet</button>`);
  hd.insertBefore(nav, spacer);
  const page = Shell.el("div", "", ""); page.id = "sheetPage";
  page.innerHTML = `<section class="card sh-card"><div class="sh-bar"><span class="sh-t">Route: KTM Tanjung Malim – Pelabuhan Klang</span><small>K 33.789 – K 34.329 · tab / ↑ ↓ / Enter to move, paste a block from Excel into any cell, click a row to focus it in the designer</small><span style="flex:1"></span><button class="ld-btn" id="shAdd">+ Add support at end</button><button class="ld-btn" id="shOpen">Open in designer ▸</button></div><div class="sh-wrap"><table class="sh"><thead></thead><tbody></tbody></table></div></section>`;
  document.body.insertBefore(page, document.querySelector(".app").nextSibling);
  const thead = Shell.$q("thead", page), tbody = Shell.$q("tbody", page);
  const show = p => { document.body.classList.toggle("sheet-mode", p === "s"); nav.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.p === p)); if (p === "s") render(true); else window.dispatchEvent(new Event("resize")); };
  nav.onclick = e => { const b = e.target.closest("button"); if (b) show(b.dataset.p); };
  Shell.$q("#shOpen", page).onclick = () => show("d");
  Shell.$q("#shAdd", page).onclick = () => { const ms = LD.state.masts, l = ms[ms.length - 1], id = Object.keys(l.lines)[0]; LD.insertAfter(l, id); };
  const COLS = ["ch", "span", ...LD.lines.flatMap(L => ["R" + L.id, "b" + L.id, "T" + L.id])];       // editable columns, left to right (for arrow-key and paste navigation)
  const fmtV = (k, m, d) => k === "ch" ? m._ch.toFixed(0) : k === "span" ? (m.span ? m.span.toFixed(0) : "") : k[0] === "R" ? (d.R == null ? "" : d.R) : k[0] === "b" ? d.b.toFixed(2) : d.T;
  function apply(m, key, txt) {
    const v = parseFloat(txt), id = key.slice(1);
    if (key === "ch") { if (!isNaN(v)) LD.setCh(m, v); } else if (key === "span") { if (!isNaN(v)) LD.setSpan(m, v); }
    else if (m.lines[id]) { if (key[0] === "R") LD.setField(m, id, "R", isNaN(v) || v === 0 ? null : v); else if (!isNaN(v)) LD.setField(m, id, key[0], v); }
  }
  function render(force) {
    if (!document.body.classList.contains("sheet-mode")) return;
    if (!force && tbody.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
    thead.innerHTML = `<tr><th rowspan="2">#</th><th rowspan="2" style="text-align:left">Support</th><th rowspan="2">Chainage m</th><th rowspan="2">Span m</th><th rowspan="2">Serves</th>${LD.lines.map(L => `<th class="g" colspan="4" style="color:${L.color}">${L.name}</th>`).join("")}<th rowspan="2"></th></tr>
      <tr class="h2">${LD.lines.map(() => `<th class="gs" style="border-left:2px solid var(--line)">R after m</th><th>b m</th><th>T<sub>S</sub> mm</th><th>Side</th>`).join("")}</tr>`;
    const fl = LD.state.focus.line, f = LD.focusMasts() || [], ms = LD.state.masts; tbody.innerHTML = "";
    ms.forEach((m, r) => {
      const tr = Shell.el("tr", f[1] === m ? "cur" : f.includes(m) ? "near" : "");
      const first = r === 0;
      let h = `<td class="n">${r + 1}</td><td class="lbl">${m.label}</td>
        <td><input class="ld-in${m.mode === "span" ? " derived" : ""}" data-r="${r}" data-k="ch" value="${fmtV("ch", m)}"></td>
        <td><button class="lock${m.mode === "span" ? " on" : ""}" data-lock title="■ chainage drives · □ span drives">${m.mode === "span" ? "□" : "■"}</button><input class="ld-in w${m.mode === "typed" ? " derived" : ""}" data-r="${r}" data-k="span" value="${first ? "" : fmtV("span", m)}" ${first ? "disabled" : ""}></td>
        <td>${LD.lines.map(L => `<span class="ld-chip${m.lines[L.id] ? " on" : ""}" data-l="${L.id}">${L.id}</span>`).join(" ")}</td>`;
      LD.lines.forEach(L => {
        const d = m.lines[L.id], k = LD.lineMasts(L.id), last = k[k.length - 1] === m;
        if (!d) { h += `<td class="gs off"></td><td class="off"></td><td class="off"></td><td class="off"></td>`; return; }
        h += `<td class="gs"><input class="ld-in w" data-r="${r}" data-k="R${L.id}" placeholder="∞" value="${fmtV("R" + L.id, m, d)}" ${last ? "disabled" : ""}></td>
          <td><input class="ld-in w" data-r="${r}" data-k="b${L.id}" value="${fmtV("b" + L.id, m, d)}"></td>
          <td><input class="ld-in w" data-r="${r}" data-k="T${L.id}" value="${fmtV("T" + L.id, m, d)}"></td>
          <td style="text-align:center"><button class="sd" data-side="${L.id}">${d.side > 0 ? "L" : "R"}</button></td>`;
      });
      h += `<td><button class="ic" data-ins title="Insert a support after this one">+</button><button class="ic" data-del title="Delete this support">×</button></td>`;
      tr.innerHTML = h; tbody.appendChild(tr);
      tr.addEventListener("click", e => { const L = LD.lines.find(l => m.lines[l.id] && l.id === (e.target.dataset.k || "").slice(1)) || LD.lineOf(m.lines[fl] ? fl : Object.keys(m.lines)[0]); const idx = LD.lineMasts(L.id).indexOf(m); if (idx >= 0 && !e.target.closest("[data-del],[data-ins]")) LD.setFocus(L.id, idx); });
      tr.querySelectorAll(".ld-chip").forEach(c => c.onclick = e => { e.stopPropagation(); LD.toggleLine(m, c.dataset.l); });
      tr.querySelectorAll("[data-side]").forEach(b => b.onclick = e => { e.stopPropagation(); LD.setField(m, b.dataset.side, "side", -m.lines[b.dataset.side].side); });
      tr.querySelector("[data-lock]").onclick = e => { e.stopPropagation(); if (first) return; m.mode = m.mode === "span" ? "typed" : "span"; LD.changed(); };
      tr.querySelector("[data-ins]").onclick = e => { e.stopPropagation(); LD.insertAfter(m, Object.keys(m.lines)[0]); };
      tr.querySelector("[data-del]").onclick = e => { e.stopPropagation(); LD.removeMast(m); };
    });
  }
  tbody.addEventListener("focusin", e => { if (e.target.tagName === "INPUT") e.target.select(); });
  tbody.addEventListener("change", e => { const i = e.target; if (i.tagName === "INPUT") apply(LD.state.masts[+i.dataset.r], i.dataset.k, i.value); });
  tbody.addEventListener("focusout", () => setTimeout(() => render(), 0));
  tbody.addEventListener("keydown", e => {
    const i = e.target; if (i.tagName !== "INPUT") return;
    const mv = (dr, dc) => { let r = +i.dataset.r + dr, c = COLS.indexOf(i.dataset.k) + dc; for (let n = 0; n < 60; n++) { const t = tbody.querySelector(`input[data-r="${r}"][data-k="${COLS[c]}"]:not([disabled])`); if (t) { e.preventDefault(); i.blur(); setTimeout(() => { const t2 = tbody.querySelector(`input[data-r="${r}"][data-k="${COLS[c]}"]`) || t; t2.focus(); }, 5); return; } if (dr) r += dr; else c += dc; if (r < 0 || r >= LD.state.masts.length || c < 0 || c >= COLS.length) return; } };
    if (e.key === "ArrowDown" || e.key === "Enter") mv(1, 0); else if (e.key === "ArrowUp") mv(-1, 0);
  });
  tbody.addEventListener("paste", e => {                                // paste a block (rows x columns) starting at the focused cell
    const i = e.target; if (i.tagName !== "INPUT") return;
    const rows = (e.clipboardData.getData("text") || "").trim().split(/\r?\n/).map(l => l.split("\t")); if (rows.length === 1 && rows[0].length === 1) return;
    e.preventDefault(); const r0 = +i.dataset.r, c0 = COLS.indexOf(i.dataset.k);
    rows.forEach((cells, dr) => cells.forEach((t, dc) => { const m = LD.state.masts[r0 + dr], k = COLS[c0 + dc]; if (m && k) apply(m, k, t.trim()); }));
  });
  LD.on(() => render());
  window.addEventListener("load", () => render());
  if (location.hash === "#sheet") show("s");
};
