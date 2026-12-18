"""Build the five track-geometry entry prototypes.  python build.py -> track-entry-N-name.html (standalone)."""
import pathlib
here = pathlib.Path(__file__).parent
src = lambda n: (here / "src" / n).read_text(encoding="utf-8")
PROTOS = [("1", "console", "Console", "type it"), ("2", "ruler", "Ruler", "click it"), ("3", "hotbar", "Hotbar", "build it"), ("3.1", "hotbar", "Hotbar 3.1", "refined"),
          ("4", "zones", "Zones", "generate it"), ("5", "viewport", "Viewport", "place it")]
for n, slug, title, tag in PROTOS:
    nav = "".join(f'<a href="track-entry-{k}-{s}.html" class="{"on" if k == n else ""}" title="{t}"><b>{k}</b>{t}</a>' for k, s, t, _ in PROTOS)
    brand = ('<div class="brand"><b>Track Alignment</b><span class="bar">|</span><input id="tname" class="tname" type="text" placeholder="Name this track…" maxlength="60" spellcheck="false" aria-label="Track name"></div>' if n == "3.1"
             else f'<div class="brand"><b>Track geometry entry</b><span>prototype {n}{" of 5" if "." not in n else ""} · {title} — {tag}</span></div>')
    page_title = "Track Alignment" if n == "3.1" else f"Track geometry entry · prototype {n}: {title}"
    page = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{page_title}</title>
<style>
{src("tk.css")}
{src(f"p{n}.css")}
</style></head>
<body>
<div class="app">
  <aside class="panel card">
    <div class="phead">{brand}{"" if n == "3.1" else f'<nav class="protos">{nav}</nav>'}</div>
    <div class="pbody" id="pbody"></div>
    <div class="pfoot" id="pfoot"></div>
  </aside>
  <main class="card" id="view"></main>
</div>
<script>
{src("tk.js")}
</script>
<script>
{src(f"p{n}.js")}
</script>
</body></html>
"""
    out = here / f"track-entry-{n}-{slug}.html"
    out.write_text(page, encoding="utf-8", newline="")
    print("wrote", out.name, len(page) // 1024, "KB")
