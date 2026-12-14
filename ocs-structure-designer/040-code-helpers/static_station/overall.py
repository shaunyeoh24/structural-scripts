import re, openpyxl
src = "../../020-excel-design-repository/static-station/Static_Station canopy.xlsx"
wf = openpyxl.load_workbook(src); wv = openpyxl.load_workbook(src, data_only=True)
o = wf["Overall Cases"]
for r in range(8, 34):
    lab = o.cell(r,1).value
    if lab is None: continue
    for c in range(3, 15):
        f = o.cell(r,c).value
        if not (isinstance(f,str) and f.startswith("=")): continue
        m = re.match(r"^='(.+)'!([A-Z]+)(\d+)$", f)
        if not m: print("odd",o.cell(r,c).coordinate,f); continue
        sh, col, row = m.group(1), m.group(2), int(m.group(3))
        src_lab = wv[sh].cell(row,1).value
        print(f"{r:2d} {str(lab):12s} {o.cell(4,c).coordinate[0]} <- {sh:20s} {col}{row:<4d} src label: {src_lab}")
