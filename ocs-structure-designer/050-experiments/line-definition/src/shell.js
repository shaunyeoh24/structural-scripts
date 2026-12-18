// ============================================================ shell: left "Line definition" panel + the Line map card (plan / 3D)
const Shell = (() => {
  const $q = (q, r = document) => r.querySelector(q);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // ---- left column: the new panel sits above the existing input window
  const aside = $q("#inputs"), left = el("div", "leftcol");
  aside.parentNode.insertBefore(left, aside); left.appendChild(aside);
  function panel(title, sub) {
    const card = el("section", "card ld-panel");
    card.innerHTML = `<h2 class="ld-h"><i style="background:var(--curve)"></i>${title}<span class="ld-sub">${sub || ""}</span><button class="secbtn" aria-label="Collapse"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button></h2><div class="ld-body"></div>`;
    $q(".ld-h", card).onclick = () => card.classList.toggle("collapsed");
    left.insertBefore(card, aside);
    return $q(".ld-body", card);
  }

  // ---- shared header strip: line switch + i-1/i/i+1 navigation
  function navBar(host) {
    const bar = el("div", "ld-nav");
    bar.innerHTML = `<div class="seg ld-lines"></div><button class="btn" data-d="-1" title="Previous support (←)">◀</button><span class="ld-where"></span><button class="btn" data-d="1" title="Next support (→)">▶</button>`;
    const lb = $q(".ld-lines", bar);
    LD.lines.forEach(L => { const b = el("button", "", L.name); b.dataset.l = L.id; b.onclick = () => LD.setFocus(L.id, LD.state.focus.idx); lb.appendChild(b); });
    bar.querySelectorAll("[data-d]").forEach(b => b.onclick = () => LD.go(+b.dataset.d));
    const upd = () => {
      lb.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.l === LD.state.focus.line));
      const f = LD.focusMasts(); $q(".ld-where", bar).innerHTML = f ? `<b>${f[1].label}</b><small>${LD.fmtCh(f[0]._ch)} · ${LD.fmtCh(f[1]._ch)} · ${LD.fmtCh(f[2]._ch)}</small>` : "need 3 supports";
    };
    LD.on(upd); upd(); host.appendChild(bar); return bar;
  }

  // ---- Line map card
  function mapCard() {
    const main = $q("main"), card = el("section", "card ld-map");
    card.innerHTML = `<div class="vizhead"><b class="ld-mt">Line map</b>
      <div class="seg" id="mapMode"><button data-m="p" class="on">Plan</button><button data-m="3">3D</button></div>
      <label class="ctl">Lateral exaggeration <span class="vnum"><span>×</span><input type="number" id="mapYs" min="1" max="100" step="1" value="10"></span></label>
      <label class="ctl"><input type="checkbox" id="mapFollow" checked> follow focus</label>
      <button class="btn" id="mapFit">Fit all</button></div>
      <div class="stage"><div class="frame ld-frame"><canvas id="mapCv"></canvas><div class="hint tl">drag: pan / orbit · wheel: zoom · click a highlighted mast to select it</div></div></div>
      <div class="legend"><span><i style="background:var(--accent)"></i>i−1, i, i+1 (clickable)</span><span><i style="background:#9aa7b3"></i>other supports</span><span><i style="background:var(--curve)"></i>focus line</span></div>`;
    main.insertBefore(card, main.firstChild);
    navBar($q(".vizhead", card));
    const cv = $q("#mapCv", card), cx = cv.getContext("2d");
    const V = { mode: "p", cx: 0, scale: 3, ys: 10, yaw: -0.5, pitch: 0.7, follow: true };
    let hits = [], W = 0, H = 0, dpr = 1;
    const size = () => { const r = cv.parentNode.getBoundingClientRect(); dpr = window.devicePixelRatio || 1; W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px"; draw(); };
    const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
    const fitAll = () => { const ms = LD.state.masts; V.cx = (ms[0]._ch + ms[ms.length - 1]._ch) / 2; V.scale = (W - 60) / Math.max(50, ms[ms.length - 1]._ch - ms[0]._ch + 80); };
    function proj(x, y, z) {                                              // world (ch, lateral, up) -> screen; plan is top-down, 3D is orbit
      y *= V.ys;
      if (V.mode === "p") return [W / 2 + (x - V.cx) * V.scale, H / 2 - y * V.scale];
      const X = x - V.cx, c = Math.cos(V.yaw), s = Math.sin(V.yaw), cp = Math.cos(V.pitch), sp = Math.sin(V.pitch);
      const a = X * c - y * s, b = X * s + y * c;
      return [W / 2 + a * V.scale, H * 0.62 - (b * sp + z * 3 * cp) * V.scale];   // heights are exaggerated x3 only (the lateral exaggeration would make masts absurd)
    }
    function draw() {
      if (!W) return;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); cx.fillStyle = css("--canvas"); cx.fillRect(0, 0, W, H);
      hits = [];
      const f = LD.focusMasts(), fl = LD.state.focus.line, ink = css("--ink"), grey = css("--axis"), acc = css("--accent");
      if (V.follow && f) V.cx = f[1]._ch;
      // chainage grid every 50 m
      const ms0 = LD.state.masts, c0 = ms0[0]._ch, c1 = ms0[ms0.length - 1]._ch;
      cx.font = "10px Inter,sans-serif"; cx.textAlign = "center";
      for (let c = Math.ceil(c0 / 50) * 50; c <= c1; c += 50) {
        const [x1, y1] = proj(c, 6, 0), [x2, y2] = proj(c, -10, 0);
        cx.strokeStyle = css("--grid"); cx.lineWidth = 1; cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke();
        cx.fillStyle = grey; cx.globalAlpha = .7; cx.fillText((c / 1000).toFixed(2), x2, y2 + 12); cx.globalAlpha = 1;
      }
      // tracks
      LD.lines.forEach(L => {
        const g = LD.geo()[L.id]; if (!g || !g.pts.length) return;
        cx.strokeStyle = L.id === fl ? L.color : grey; cx.globalAlpha = L.id === fl ? 1 : .45; cx.lineWidth = L.id === fl ? 3 : 2; cx.beginPath();
        g.pts.forEach((p, k) => { const [x, y] = proj(p.x, p.y, 0); k ? cx.lineTo(x, y) : cx.moveTo(x, y); }); cx.stroke(); cx.globalAlpha = 1;
        cx.save(); cx.setLineDash([3, 4]); cx.lineWidth = 1; cx.strokeStyle = grey;                 // sleepers hint: rail gauge pair
        cx.restore();
        const q = g.pts[0], [lx, ly] = proj(q.x, q.y, 0); cx.fillStyle = L.id === fl ? L.color : grey; cx.textAlign = "left"; cx.font = "600 11px Inter,sans-serif"; cx.fillText(L.name, 8, ly - 8 > 14 ? Math.max(14, Math.min(H - 6, ly - 8)) : 14); void lx;
      });
      // contact wire of the focus line (3D): polyline at 5.3 m with the stagger
      if (V.mode === "3" && f) {
        cx.strokeStyle = css("--wire"); cx.lineWidth = 1.5; cx.beginPath();
        LD.lineMasts(fl).forEach((m, k, a) => { const d = m.lines[fl], q = LD.posAt(fl, m._ch), t = d.b; const [x, y] = proj(q.x - Math.sin(q.th) * t, q.y + Math.cos(q.th) * t, 5.3); k ? cx.lineTo(x, y) : cx.moveTo(x, y); void a; });
        cx.stroke();
      }
      // supports: grey unless in the focus triple on the focus line
      const triple = f || [];
      LD.state.masts.forEach(m => {
        const p = LD.mastXY(m), k = triple.indexOf(m), on = k >= 0, onLine = !!m.lines[fl];
        const [x, y] = proj(p.x, p.y, 0), [xt, yt] = proj(p.x, p.y, 9);
        cx.globalAlpha = on ? 1 : onLine ? .5 : .25;
        if (V.mode === "3") { cx.strokeStyle = on ? acc : grey; cx.lineWidth = on ? 3 : 2; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(xt, yt); cx.stroke(); }
        cx.fillStyle = on ? acc : grey; cx.beginPath(); cx.arc(V.mode === "3" ? xt : x, V.mode === "3" ? yt : y, on ? 6 : 3.5, 0, 7); cx.fill();
        if (on) {
          const tx = V.mode === "3" ? xt : x, ty = V.mode === "3" ? yt : y;
          cx.fillStyle = ink; cx.font = "600 11px Inter,sans-serif"; cx.textAlign = "center"; cx.fillText(["i−1", "i", "i+1"][k], tx, ty - 11);
          cx.font = "10px Inter,sans-serif"; cx.fillStyle = css("--muted"); cx.fillText(m.label, tx, ty + 20);
          hits.push({ x: tx, y: ty, k });
          cx.strokeStyle = acc; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(tx, ty, 10, 0, 7); cx.stroke();
        }
        cx.globalAlpha = 1;
      });
    }
    LD.on(draw);
    new ResizeObserver(size).observe(cv.parentNode); size(); fitAll(); V.follow = true;
    cv.addEventListener("wheel", e => { e.preventDefault(); V.scale *= e.deltaY < 0 ? 1.15 : 1 / 1.15; draw(); }, { passive: false });
    let drag = null;
    cv.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, cx: V.cx, yaw: V.yaw, pitch: V.pitch, moved: false }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", e => {
      if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true; if (!drag.moved) return;
      if (V.mode === "p") { V.cx = drag.cx - dx / V.scale; V.follow = false; $q("#mapFollow", card).checked = false; }
      else { V.yaw = drag.yaw + dx * .008; V.pitch = Math.max(.1, Math.min(1.5, drag.pitch + dy * .008)); }
      draw();
    });
    cv.addEventListener("pointerup", e => {
      if (drag && !drag.moved) { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = hits.find(h => Math.hypot(h.x - x, h.y - y) < 14); if (h && typeof selectSup === "function") selectSup(h.k); }
      drag = null;
    });
    $q("#mapMode", card).onclick = e => { const b = e.target.closest("button"); if (!b) return; V.mode = b.dataset.m; $q("#mapMode", card).querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); draw(); };
    $q("#mapYs", card).oninput = e => { V.ys = Math.max(1, +e.target.value || 1); draw(); };
    $q("#mapFollow", card).onchange = e => { V.follow = e.target.checked; draw(); };
    $q("#mapFit", card).onclick = () => { V.follow = false; $q("#mapFollow", card).checked = false; fitAll(); draw(); };
    V.scale = 2.2; V.follow = true;
    if (location.hash === "#3d") $q("#mapMode [data-m=\"3\"]", card).click();
    return card;
  }

  // keyboard: ← → move the focus (unless typing in a box)
  document.addEventListener("keydown", e => {
    if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) return;
    if (e.key === "ArrowRight") { LD.go(1); e.preventDefault(); } else if (e.key === "ArrowLeft") { LD.go(-1); e.preventDefault(); }
  });

  const ready = fn => { if (typeof LD_NOMAP === "undefined") mapCard(); fn(); if (typeof LD_SHEET !== "undefined") Shell.sheet(); window.addEventListener("load", () => LD.changed()); };
  const api = { panel, navBar, el, $q, ready };
  return api;
})();
