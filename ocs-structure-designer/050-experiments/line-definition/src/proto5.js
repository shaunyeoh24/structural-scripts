// PROTOTYPE 5 - Paste / text definition. The focus line as plain tab- or space-separated text (paste from Excel, copy back to Excel).
// Parsed live; the i-1/i/i+1 rows are highlighted and follow the arrows; bad rows are flagged.
Shell.ready(() => {
  const body = Shell.panel("Line definition", "paste / text");
  body.innerHTML = `<div class="ld-nav-host"></div>
  <div class="tx5"><pre id="t5hl"></pre><textarea id="t5" spellcheck="false" wrap="off"></textarea></div>
  <div class="tx5err" id="t5err"></div>
  <div class="step4"><button class="ld-btn" id="t5copy">Copy</button><button class="ld-btn" id="t5reset">Reset text from model</button></div>
  <p class="ld-note">One support per row of the focus line: <b>chainage m · R after m (blank or - = straight) · b m · T<sub>S</sub> mm · side (L/R)</b>. Separate with tabs, spaces or commas. Extra rows add supports, missing rows remove them from this line. Click a row to focus it.</p>`;
  Shell.navBar(Shell.$q(".ld-nav-host", body));
  const ta = Shell.$q("#t5", body), hl = Shell.$q("#t5hl", body), err = Shell.$q("#t5err", body);
  let rowsOf = [], lineKey = null, typing = false;
  const HEAD = "# chainage\tR_after\tb\tT_S\tside";
  function toText() { const L = LD.state.focus.line; return HEAD + "\n" + LD.lineMasts(L).map(m => { const d = m.lines[L]; return [m._ch.toFixed(0), d.R == null ? "-" : d.R, d.b.toFixed(2), d.T, d.side > 0 ? "L" : "R"].join("\t"); }).join("\n"); }
  function parse() {
    const rows = [], errs = []; rowsOf = [];
    ta.value.split("\n").forEach((ln, i) => {
      const t = ln.trim(); if (!t || t.startsWith("#")) { rowsOf.push(-1); return; }
      const p = t.split(/[\s,;]+/), ch = parseFloat(p[0]), R = /^-?$/.test(p[1] || "-") || p[1] === "∞" ? null : parseFloat(p[1]), b = parseFloat(p[2]), T = parseFloat(p[3]), s = (p[4] || "").toUpperCase();
      const bad = isNaN(ch) || (R !== null && isNaN(R)) || isNaN(b) || isNaN(T) || !/^[LR]$/.test(s) || (rows.length && ch <= rows[rows.length - 1].ch);
      if (bad) { errs.push("row " + (i + 1)); rowsOf.push(-2); return; }
      rowsOf.push(rows.length); rows.push({ ch, R, b, T, side: s === "L" ? 1 : -1 });
    });
    return { rows, errs };
  }
  function paintHL() {
    const f = LD.focusMasts(), ms = LD.lineMasts(LD.state.focus.line), idx = LD.state.focus.idx;
    hl.innerHTML = ta.value.split("\n").map((_, i) => { const r = rowsOf[i]; const cls = r === -2 ? "err" : r >= 0 && f && Math.abs(r - idx) <= 1 ? (r === idx ? "hl cur" : "hl") : "hl0"; return `<span class="${cls}">&nbsp;</span>`; }).join("");
    hl.scrollTop = ta.scrollTop; void ms;
  }
  function fromText() {
    const { rows, errs } = parse(); err.textContent = errs.length ? "Cannot read: " + errs.join(", ") + " (chainage must increase; side L/R)" : "";
    if (!errs.length && rows.length >= 3) { typing = true; LD.replaceLineMasts(LD.state.focus.line, rows); typing = false; }
    paintHL();
  }
  function reset() { ta.value = toText(); parse(); paintHL(); err.textContent = ""; }
  ta.addEventListener("input", fromText);
  ta.addEventListener("scroll", () => { hl.scrollTop = ta.scrollTop; });
  ta.addEventListener("click", () => { const row = ta.value.slice(0, ta.selectionStart).split("\n").length - 1, r = rowsOf[row]; if (r >= 0) LD.setFocus(LD.state.focus.line, r); });
  Shell.$q("#t5copy", body).onclick = () => navigator.clipboard && navigator.clipboard.writeText(ta.value);
  Shell.$q("#t5reset", body).onclick = reset;
  LD.on(() => { if (document.activeElement === ta || typing) { parse(); paintHL(); return; } const k = LD.state.focus.line; if (k !== lineKey || !ta.value) { lineKey = k; reset(); } else { ta.value = toText(); parse(); paintHL(); } });
  reset();
});
