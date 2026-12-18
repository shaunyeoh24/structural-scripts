"""Build the five line-definition prototypes: radial-force toy + shared core/shell + one prototype each.
   python build.py   ->  proto-1-table.html ... proto-5-paste.html (standalone, open in a browser)"""
import pathlib, re
here = pathlib.Path(__file__).parent
toy = (here / "../radial-force/radial-force-toy.html").read_text(encoding="utf-8")
src = lambda n: (here / "src" / n).read_text(encoding="utf-8")
PROTOS = [("1", "table", "Support table"), ("2", "filmstrip", "Filmstrip of cards"), ("3", "ruler", "Chainage ruler"),
          ("4", "stepper", "Trio stepper"), ("5", "paste", "Paste / text")]
for n, slug, title in PROTOS:
    css = src("base.css") + src(f"proto{n}.css")
    js = src("core.js") + "\n" + src("shell.js") + "\n" + src(f"proto{n}.js")
    out = toy.replace("</style>", css + "\n</style>", 1).replace("</body>", f"<script>\n\"use strict\";\n{js}\n</script>\n</body>", 1)
    out = re.sub(r"<title>.*?</title>", f"<title>Line definition prototype {n}: {title}</title>", out, count=1)
    out = out.replace("<h1>Radial force playground</h1>", f"<h1>Line definition · prototype {n}: {title}</h1>", 1)
    (here / f"proto-{n}-{slug}.html").write_text(out, encoding="utf-8", newline="")
    print("wrote", f"proto-{n}-{slug}.html", len(out) // 1024, "KB")

# ---- v0.2a / v0.2b: the playground itself, no Line map card, a Spreadsheet page behind a top navbar, and one line-definition panel
# a = filmstrip of cards (prototype 2), b = chainage ruler (prototype 3). Written next to the playground.
for tag, n, title in [("a", "2", "filmstrip"), ("b", "3", "chainage ruler")]:
    css = src("base.css") + src("sheet.css") + src(f"proto{n}.css")
    js = "const LD_NOMAP = true, LD_SHEET = true;\n" + src("core.js") + "\n" + src("shell.js") + "\n" + src("sheet.js") + "\n" + src(f"proto{n}.js")
    out = toy.replace("</style>", css + "\n</style>", 1).replace("</body>", f"<script>\n\"use strict\";\n{js}\n</script>\n</body>", 1)
    out = re.sub(r"<title>.*?</title>", f"<title>Radial force playground v0.2{tag}</title>", out, count=1)
    out = out.replace("<h1>Radial force playground</h1>", f"<h1>Radial force playground <small style=\"font-weight:500;color:var(--muted)\">v0.2{tag} · {title}</small></h1>", 1)
    p = here / f"../radial-force/radial-force-toy-v0.2{tag}.html"
    p.write_text(out, encoding="utf-8", newline="")
    print("wrote", p.name, len(out) // 1024, "KB")

# ---- v0.3: per-line spans + versines, left/right convention A, filmstrip / ruler toggle, spreadsheet with full headers
css = src("base.css") + src("sheet.css") + src("proto2.css") + src("proto3.css") + src("v3.css")
js = "const LD_NOMAP = true, LD_SHEET = true;\n" + src("v3-core.js") + "\n" + src("shell.js") + "\n" + src("v3-sheet.js") + "\n" + src("v3-panel.js")
out = toy.replace("</style>", css + "\n</style>", 1).replace("</body>", f"<script>\n\"use strict\";\n{js}\n</script>\n</body>", 1)
out = re.sub(r"<title>.*?</title>", "<title>Radial force playground v0.3</title>", out, count=1)
out = out.replace("<h1>Radial force playground</h1>", "<h1>Radial force playground <small style=\"font-weight:500;color:var(--muted)\">v0.3 · line definition</small></h1>", 1)
p = here / "../radial-force/radial-force-toy-v0.3.html"
p.write_text(out, encoding="utf-8", newline="")
print("wrote", p.name, len(out) // 1024, "KB")
