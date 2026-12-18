// PROTOTYPE 2 - Filmstrip of support cards. A scrolling strip; the i-1/i/i+1 cards are bright, the rest dimmed; "+" between cards inserts a support.
Shell.ready(() => {
  const body = Shell.panel("Line definition", "filmstrip of supports");
  body.innerHTML = `<div class="ld-nav-host"></div><div class="strip" id="strip"></div><p class="ld-note">Click a card (or ◀ ▶ / ← →) to move the focus. Chips choose which lines a mast serves; chainage is shared, R/b/T<sub>S</sub> follow the line tab above.</p>`;
  Shell.navBar(Shell.$q(".ld-nav-host", body));
  const strip = Shell.$q("#strip", body);
  function render() {
    if (strip.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
    const L = LD.state.focus.line, ms = LD.lineMasts(L), f = LD.focusMasts() || [], cur = f[1];
    strip.innerHTML = "";
    ms.forEach((m, k) => {
      const d = m.lines[L], c = Shell.el("div", "mc" + (m === cur ? " cur" : f.includes(m) ? " near" : ""));
      c.innerHTML = `<h3><span>${m.label}</span><span>${LD.lines.map(l => `<span class="ld-chip${m.lines[l.id] ? " on" : ""}" data-l="${l.id}">${l.id}</span>`).join("")}</span></h3>
        <div class="f"><span>K m</span><input class="ld-in" data-k="ch" value="${m._ch.toFixed(0)}"></div>
        <div class="f"><span>R →</span><input class="ld-in" data-k="R" placeholder="∞" value="${d.R == null ? "" : d.R}" ${k === ms.length - 1 ? "disabled" : ""}></div>
        <div class="f"><span>b m</span><input class="ld-in" data-k="b" value="${d.b.toFixed(2)}"></div>
        <div class="f"><span>T<sub>S</sub></span><input class="ld-in" data-k="T" value="${d.T}"></div>
        <div class="f"><span>side</span><button class="ld-btn" data-k="side">${d.side > 0 ? "left" : "right"}</button></div>
        <span class="gap">${k < ms.length - 1 ? "span " + (ms[k + 1]._ch - m._ch).toFixed(0) + " m →" : "end"}</span>`;
      c.onclick = e => { if (!e.target.closest("input,button")) LD.setFocus(L, k); };
      c.querySelectorAll(".ld-chip").forEach(x => x.onclick = e => { e.stopPropagation(); LD.toggleLine(m, x.dataset.l); });
      c.querySelectorAll("input").forEach(x => {
        x.addEventListener("focus", () => { x.select(); LD.setFocus(L, k); });
        x.addEventListener("change", () => { const v = parseFloat(x.value), key = x.dataset.k; if (key === "ch" && !isNaN(v)) LD.setCh(m, v); else if (key === "R") LD.setField(m, L, "R", isNaN(v) || v === 0 ? null : v); else if (!isNaN(v)) LD.setField(m, L, key, v); });
        x.addEventListener("keydown", e => { if (e.key === "Enter") x.blur(); });
      });
      c.querySelector("[data-k=side]").onclick = () => LD.setField(m, L, "side", -d.side);
      strip.appendChild(c);
      if (k < ms.length - 1) { const b = Shell.el("button", "ins", "+"); b.title = "Insert a support after " + m.label; b.onclick = () => LD.insertAfter(m, L); strip.appendChild(b); }
    });
    const cc = Shell.$q(".mc.cur", strip); if (cc) strip.scrollTo({ left: cc.offsetLeft - strip.clientWidth / 2 + cc.clientWidth / 2, behavior: "smooth" });
  }
  body.addEventListener("focusout", () => setTimeout(render, 0));
  LD.on(render); render();
});
