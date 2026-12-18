// PROTOTYPE 4 - Trio stepper. Only the three supports the radial check uses (i-1, i, i+1) are editable, with the two spans between them;
// step along the line with the big arrows or jump with the dropdown. Everything else is just context on the map.
Shell.ready(() => {
  const body = Shell.panel("Line definition", "i−1 · i · i+1 stepper");
  body.innerHTML = `<div class="ld-nav-host"></div><div class="tr4" id="tr4"></div>
  <div class="step4"><button class="ld-btn" id="s4p">◀ i−1</button><select id="s4sel" title="Jump to a support"></select><button class="ld-btn" id="s4n">i+1 ▶</button></div>
  <div class="step4" style="margin-top:8px"><button class="ld-btn" id="s4add">+ Insert support after i</button><button class="ld-btn" id="s4del">Delete i</button></div>
  <p class="ld-note">The span lengths and radii sit on the connectors; edit a span length and the next support's chainage follows (its chainage switches to "from span").</p>`;
  Shell.navBar(Shell.$q(".ld-nav-host", body));
  const tr = Shell.$q("#tr4", body), sel = Shell.$q("#s4sel", body);
  const inp = (val, fn, extra) => { const i = Shell.el("input", "ld-in", ""); i.value = val; if (extra) i.placeholder = extra; i.onfocus = () => i.select(); i.onchange = () => fn(parseFloat(i.value), i.value); i.onkeydown = e => { if (e.key === "Enter") i.blur(); }; return i; };
    function render() {
    if (tr.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
    const L = LD.state.focus.line, f = LD.focusMasts(), ms = LD.lineMasts(L); tr.innerHTML = ""; if (!f) return;
    tr.insertAdjacentHTML("beforeend", `<div class="h"></div><div class="h">Ch. m</div><div class="h">b m</div><div class="h">T<sub>S</sub> mm</div><div class="h">Side</div>`);
    f.forEach((m, k) => {
      const d = m.lines[L], nx = f[k + 1], cell = el => { const c = Shell.el("div", "c" + (k === 1 ? " cur" : "")); c.appendChild(el); tr.appendChild(c); };
      cell(Shell.el("div", "nm", `<b>${["i−1", "i", "i+1"][k]}</b><small>${m.label}</small>`));
      cell(inp(m._ch.toFixed(0), v => !isNaN(v) && LD.setCh(m, v)));
      cell(inp(d.b.toFixed(2), v => !isNaN(v) && LD.setField(m, L, "b", v)));
      cell(inp(d.T, v => !isNaN(v) && LD.setField(m, L, "T", v)));
      const sb = Shell.el("button", "ld-btn", d.side > 0 ? "left" : "right"); sb.onclick = () => LD.setField(m, L, "side", -d.side); cell(sb);
      if (nx) {                                                        // connector row: the span to the next support
        const cn = Shell.el("div", "cn"); cn.innerHTML = `<span>span</span>`;
        cn.appendChild(inp((nx._ch - m._ch).toFixed(0), v => !isNaN(v) && LD.setSpan(nx, v))); cn.insertAdjacentHTML("beforeend", `<span>m &nbsp; R</span>`);
        cn.appendChild(inp(d.R == null ? "" : d.R, v => LD.setField(m, L, "R", isNaN(v) || v === 0 ? null : v), "∞")); cn.insertAdjacentHTML("beforeend", `<span>m</span>`);
        tr.appendChild(cn);
      }
    });
    sel.innerHTML = ms.map((m, k) => `<option value="${k}" ${m === f[1] ? "selected" : ""} ${k < 1 || k > ms.length - 2 ? "disabled" : ""}>${m.label} (${m._ch.toFixed(0)} m)</option>`).join("");
  }
  sel.onchange = () => LD.setFocus(LD.state.focus.line, +sel.value);
  Shell.$q("#s4p", body).onclick = () => LD.go(-1); Shell.$q("#s4n", body).onclick = () => LD.go(1);
  Shell.$q("#s4add", body).onclick = () => { const f = LD.focusMasts(); if (f) LD.insertAfter(f[1], LD.state.focus.line); };
  Shell.$q("#s4del", body).onclick = () => { const f = LD.focusMasts(); if (f) LD.removeMast(f[1]); };
  body.addEventListener("focusout", () => setTimeout(render, 0));
  LD.on(render); render();
});
