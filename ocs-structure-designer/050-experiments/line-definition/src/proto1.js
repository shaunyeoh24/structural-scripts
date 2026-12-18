// PROTOTYPE 1 - Support table. One row per support on the focus line; typed chainage OR span (padlock = which one drives); click a row / use arrows to move the focus.
Shell.ready(() => {
  const body = Shell.panel("Line definition", "table of supports");
  body.innerHTML = `<div class="ld-nav-host"></div><div class="t1-wrap"><table class="t1"><thead><tr><th>Support</th><th>Chainage m</th><th>Span m</th><th>R after m</th><th>b m</th><th>T<sub>S</sub> mm</th><th>Side</th><th></th></tr></thead><tbody></tbody></table></div>
  <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="ld-btn" id="t1add">+ Insert after focus</button><button class="ld-btn" id="t1del">Delete focus support</button></div>
  <p class="ld-note">Chainage is shared by a mast on every line it serves (chips); R, b, T<sub>S</sub> and side are per line. R is the span after the support, + turns left, blank = straight. Padlock: ■ typed chainage drives, □ span drives.</p>`;
  Shell.navBar(Shell.$q(".ld-nav-host", body));
  const tb = Shell.$q("tbody", body);
  const num = (v, d) => v == null ? "" : (+v).toFixed(d);
  function render() {
    const L = LD.state.focus.line, ms = LD.lineMasts(L), f = LD.focusMasts() || [], cur = f[1];
    if (tb.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;     // don't rebuild under a box being typed in
    tb.innerHTML = "";
    ms.forEach((m, k) => {
      const d = m.lines[L], tr = Shell.el("tr", "rw" + (m === cur ? " cur" : f.includes(m) ? " near" : ""));
      const first = LD.state.masts.indexOf(m) === 0, bad = k && m._ch <= ms[k - 1]._ch;
      tr.innerHTML = `<td class="lbl">${m.label}<small>${LD.lines.map(l => `<span class="ld-chip${m.lines[l.id] ? " on" : ""}" data-l="${l.id}">${l.id}</span>`).join(" ")}</small></td>
        <td><input class="ld-in${m.mode === "span" ? " derived" : ""}${bad ? " bad" : ""}" data-k="ch" value="${num(m._ch, 0)}"></td>
        <td><div style="display:flex;align-items:center"><button class="lock${m.mode === "typed" ? " on" : ""}" data-k="lock" title="Typed chainage drives / span drives">${m.mode === "typed" ? "■" : "□"}</button><input class="ld-in${m.mode === "typed" ? " derived" : ""}" data-k="span" value="${first ? "" : num(m.span, 0)}" ${first ? "disabled" : ""}></div></td>
        <td><input class="ld-in" data-k="R" placeholder="∞" value="${d.R == null ? "" : d.R}" ${k === ms.length - 1 ? "disabled" : ""}></td>
        <td><input class="ld-in" data-k="b" value="${num(d.b, 2)}"></td>
        <td><input class="ld-in" data-k="T" value="${d.T}"></td>
        <td style="text-align:center"><button class="sd" data-k="side" title="Side of the track the support stands on">${d.side > 0 ? "L" : "R"}</button></td><td></td>`;
      tr.addEventListener("click", e => { if (e.target.tagName !== "INPUT" && !e.target.dataset.l) LD.setFocus(L, k); });
      tr.querySelectorAll(".ld-chip").forEach(c => c.onclick = () => { LD.toggleLine(m, c.dataset.l); });
      tr.querySelectorAll("[data-k]").forEach(c => {
        const key = c.dataset.k;
        if (c.tagName === "INPUT") {
          c.addEventListener("focus", () => { c.select(); LD.setFocus(L, k); });
          c.addEventListener("change", () => {
            const v = parseFloat(c.value);
            if (key === "ch" && !isNaN(v)) LD.setCh(m, v); else if (key === "span" && !isNaN(v)) LD.setSpan(m, v);
            else if (key === "R") LD.setField(m, L, "R", isNaN(v) || v === 0 ? null : v);
            else if (!isNaN(v)) LD.setField(m, L, key, v);
          });
          c.addEventListener("keydown", e => { if (e.key === "Enter") c.blur(); });
        } else c.onclick = e => { e.stopPropagation(); if (key === "side") LD.setField(m, L, "side", -d.side); else if (key === "lock") { if (m.mode === "typed" && !first) { m.mode = "span"; LD.changed(); } else { m.mode = "typed"; LD.changed(); } } };
      });
      tb.appendChild(tr);
    });
    const c = Shell.$q("tr.cur", tb); if (c) c.scrollIntoView({ block: "nearest" });
  }
  Shell.$q("#t1add", body).onclick = () => { const f = LD.focusMasts(); if (f) LD.insertAfter(f[1], LD.state.focus.line); };
  Shell.$q("#t1del", body).onclick = () => { const f = LD.focusMasts(); if (f) LD.removeMast(f[1]); };
  body.addEventListener("focusout", () => setTimeout(render, 0));
  LD.on(render); render();
});
