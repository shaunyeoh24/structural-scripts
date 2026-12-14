import sys, openpyxl
from openpyxl.worksheet.worksheet import Worksheet
src: str = "../../020-excel-design-repository/static-station/Static_Station canopy.xlsx"
wf = openpyxl.load_workbook(src)
wv = openpyxl.load_workbook(src, data_only=True)
for ws in wf:
    out: list[str] = []
    v: Worksheet = wv[ws.title]
    for row in ws.iter_rows():
        for c in row:
            if c.value is None: continue
            val = v[c.coordinate].value
            if isinstance(c.value, str) and c.value.startswith("="):
                out.append(f"{c.coordinate}\t{c.value}\t=> {val}")
            else:
                out.append(f"{c.coordinate}\t{c.value!r}")
    name = ws.title.replace(" ", "_").replace("(", "").replace(")", "")
    open(f"../../090-runs/static-station/dump_{name}.txt", "w", encoding="utf-8").write("\n".join(out))
    print(ws.title, len(out))
