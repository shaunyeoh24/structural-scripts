// ============================================================ v0.3 Spreadsheet page: every support, every line, one grid. Headers carry full name, symbol and unit.
// Per line: mast side, T_S, stagger b + side, arc span l to the next mast, versine h + curve side, derived R (exact / shortcut) and F_Ri.
Shell.sheet = () => {
  const hd = document.querySelector("header"), spacer = hd.querySelector(".spacer");
  const nav = Shell.el("div", "pnav", `<button data-p="d" class="on">Designer</button><button data-p="s">Spreadsheet</button>`);
  hd.insertBefore(nav, spacer);
  const page = Shell.el("div", "", ""); page.id = "sheetPage";
  page.innerHTML = `<section class="card sh-card"><div class="sh-bar"><span class="sh-t">Route: KTM Tanjung Malim – Pelabuhan Klang</span><small>Left / right = facing increasing chainage · arc span <i>l</i> is the track-axis length (empty = chainage difference) · F<sub>Ri</sub> uses the shortcut with H from the designer · tab / ↑ ↓ / Enter to move, paste a block from Excel (L / R for the side columns)</small><span style="flex:1"></span><button class="ld-btn" id="shAdd">+ Add support at end</button><button class="ld-btn" id="shOpen">Open in designer ▸</button></div><div class="sh-wrap"><table class="sh"><thead></thead><tbody></tbody></table></div></section>`;
  document.body.insertBefore(page, document.querySelector(".app").nextSibling);
  const thead = Shell.$q("thead", page), tbody = Shell.$q("tbody", page);
  const show = p => { document.body.classList.toggle("sheet-mode", p === "s"); nav.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.p === p)); if (p === "s") render(true); else window.dispatchEvent(new Event("resize")); };
  nav.onclick = e => { const b = e.target.closest("button"); if (b) show(b.dataset.p); };
  Shell.$q("#shOpen", page).onclick = () => show("d");
  Shell.$q("#shAdd", page).onclick = () => { const ms = LD.state.masts, l = ms[ms.length - 1], id = Object.keys(l.lines)[0]; LD.insertAfter(l, id); };

  // per-line columns: key, name, "symbol · unit"
  const LC = [["side", "Mast side", "s · L / R"], ["T", "Track to support face", "T<sub>S</sub> · mm"], ["b", "Stagger magnitude", "b · mm"], ["bs", "Stagger side", "of axis · L / R"],
    ["l", "Arc span to next mast", "l · m"], ["h", "Versine of that span", "h · mm"], ["hd", "Curve direction", "curves · L / R"],
    ["Rx", "Radius, exact", "R · m"], ["Rs", "Radius, shortcut", "l²/8h · m"], ["F", "Radial force (+ push-off)", "F<sub>Ri</sub> · N"]];
  const COLS = ["ch", "span", ...LD.lines.flatMap(L => LC.filter(c => !["Rx", "Rs", "F"].includes(c[0])).map(c => c[0] + ":" + L.id))];
  const th = (name, sub, extra = "") => `<th ${extra}><b>${name}</b><small>${sub}</small></th>`;
  const lr = v => v > 0 ? "L" : "R";

  function apply(m, key, txt) {
    const v = parseFloat(txt);
    if (key === "ch") { if (!isNaN(v)) LD.setCh(m, v); return; }
    if (key === "span") { if (!isNaN(v)) LD.setSpan(m, v); return; }
    const [k, id] = key.split(":"), d = m.lines[id]; if (!d) return;
    if (k === "side" || k === "bs" || k === "hd") LD.setField(m, id, k, UI.parseLR(txt, d[k]));
    else if (k === "l") LD.setField(m, id, "lo", txt.trim() === "" ? null : isNaN(v) ? d.lo : v);
    else if (!isNaN(v)) LD.setField(m, id, k, k === "T" ? Math.max(1, Math.abs(v)) : Math.abs(v));
  }

  function render(force) {
    if (!document.body.classList.contains("sheet-mode")) return;
    if (!force && tbody.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
    thead.innerHTML = `<tr><th rowspan="2" class="n">#</th>${th("Support", "label", 'rowspan="2" style="text-align:left"')}${th("Chainage", "K · m", 'rowspan="2"')}${th("Chainage step", "from previous · m", 'rowspan="2"')}${th("Serves", "lines", 'rowspan="2"')}${LD.lines.map(L => `<th class="g" colspan="${LC.length}" style="color:${L.color}">${L.name}</th>`).join("")}${th("Closure error", "shared masts · m", 'rowspan="2"')}<th rowspan="2"></th></tr>
      <tr class="h2">${LD.lines.map(() => LC.map((c, i) => th(c[1], c[2], i === 0 ? 'class="gs"' : "")).join("")).join("")}</tr>`;
    const fl = LD.state.focus.line, f = LD.focusMasts() || [], ms = LD.state.masts; tbody.innerHTML = "";
    ms.forEach((m, r) => {
      const tr = Shell.el("tr", f[1] === m ? "cur" : f.includes(m) ? "near" : ""), first = r === 0;
      let h = `<td class="n">${r + 1}</td><td class="lbl">${m.label}</td>
        <td><input class="ld-in${m.mode === "span" ? " derived" : ""}" data-r="${r}" data-k="ch" value="${m._ch.toFixed(0)}"></td>
        <td><button class="lock${m.mode === "span" ? " on" : ""}" data-lock title="■ chainage drives · □ step drives">${m.mode === "span" ? "□" : "■"}</button><input class="ld-in w${m.mode === "typed" ? " derived" : ""}" data-r="${r}" data-k="span" value="${first ? "" : m.span.toFixed(0)}" ${first ? "disabled" : ""}></td>
        <td>${LD.lines.map(L => `<span class="ld-chip${m.lines[L.id] ? " on" : ""}" data-l="${L.id}">${L.id}</span>`).join(" ")}</td>`;
      LD.lines.forEach(L => {
        const d = m.lines[L.id], lm = LD.lineMasts(L.id), k = lm.indexOf(m), last = k === lm.length - 1;
        if (!d) { h += LC.map((c, i) => `<td class="off${i === 0 ? " gs" : ""}"></td>`).join(""); return; }
        const sp = LD.span(m, L.id), F = LD.force(L.id, k), Fx = LD.force(L.id, k, true), inp = (key, val, o = "") => `<td><input class="ld-in w${o}" data-r="${r}" data-k="${key}:${L.id}" value="${val}"></td>`;
        h += `<td class="gs" style="text-align:center"><button class="sd" data-tg="side" data-l="${L.id}">${lr(d.side)}</button></td>`
          + inp("T", d.T) + inp("b", d.b) + `<td style="text-align:center"><button class="sd" data-tg="bs" data-l="${L.id}">${lr(d.bs)}</button></td>`
          + (last ? `<td class="off"></td><td class="off"></td><td class="off"></td>` :
            `<td><input class="ld-in w${sp.auto ? " derived" : ""}" data-r="${r}" data-k="l:${L.id}" value="${+sp.l.toFixed(2)}" title="${sp.auto ? "follows the chainage difference; type a value to override" : "typed arc length; clear to follow the chainage"}"></td>`
            + inp("h", d.h) + `<td style="text-align:center"><button class="sd" data-tg="hd" data-l="${L.id}" ${d.h > 0 ? "" : "disabled"}>${d.h > 0 ? lr(d.hd) : "–"}</button></td>`)
          + (last ? `<td class="off"></td><td class="off"></td>` : `<td class="calc">${UI.fmtR2(sp.Rexact)}</td><td class="calc">${UI.fmtR2(sp.Rshort)}</td>`)
          + (F ? `<td class="calc F ${F.F >= 0 ? "pos" : "neg"}" title="stagger ${UI.sg(F.stag, 1)} N, curve ${UI.sg(F.curve, 1)} N · exact (sine) form ${UI.sg(Fx.F, 1)} N">${UI.sg(F.F, 1)}</td>` : `<td class="off"></td>`);
      });
      const cl = LD.closure(m);
      h += `<td class="calc${cl != null && cl > 0.5 ? " warn" : ""}">${cl == null ? "" : cl.toFixed(2)}</td>`;
      h += `<td><button class="ic" data-ins title="Insert a support after this one">+</button><button class="ic" data-del title="Delete this support">×</button></td>`;
      tr.innerHTML = h; tbody.appendChild(tr);
      tr.addEventListener("click", e => {
        const lid = (e.target.dataset.k || "").split(":")[1] || (e.target.dataset.l) || (m.lines[fl] ? fl : Object.keys(m.lines)[0]);
        const L = m.lines[lid] ? lid : Object.keys(m.lines)[0], idx = LD.lineMasts(L).indexOf(m);
        if (idx >= 0 && !e.target.closest("[data-del],[data-ins],[data-tg],[data-lock]")) LD.setFocus(L, idx);
      });
      tr.querySelectorAll(".ld-chip").forEach(c => c.onclick = e => { e.stopPropagation(); LD.toggleLine(m, c.dataset.l); });
      tr.querySelectorAll("[data-tg]").forEach(b => b.onclick = e => { e.stopPropagation(); const k = b.dataset.tg, id = b.dataset.l; LD.setField(m, id, k, -m.lines[id][k]); });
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
