import re, openpyxl
src = "../../020-excel-design-repository/static-station/Static_Station canopy.xlsx"
wf = openpyxl.load_workbook(src); wv = openpyxl.load_workbook(src, data_only=True)
want = {"30":"F","35":"G","40":"H"}
for name in [s for s in wf.sheetnames if "(W" in s]:
    f, v = wf[name], wv[name]
    # locate applied block
    start = next(r for r in range(1,f.max_row+1) if f.cell(r,1).value=="APPLIED LOAD IN STAAD")
    hdr = str(v.cell(start+2,2).value)
    exp = want.get(hdr, "?")
    bad=[]
    for r in range(start, f.max_row+1):
        c = f.cell(r,2).value
        if isinstance(c,str) and re.match(r"^=([FGH])\d+$", c):
            if c[1] != exp: bad.append((f.cell(r,1).value, f"B{r}", c, v.cell(r,2).value))
    # wind pressure per case rows
    ps = [(f.cell(r,2).value, f.cell(r,3).value, v.cell(r,3).value) for r in range(1,start) if isinstance(f.cell(r,1).value,str) and f.cell(r,1).value.strip().startswith("Case")]
    print(name, "hdr", hdr, "expect col", exp, "| pressure rows", ps)
    for b in bad: print("    MISMATCH", b)
