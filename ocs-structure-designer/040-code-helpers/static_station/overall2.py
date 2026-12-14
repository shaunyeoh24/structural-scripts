import re, openpyxl
src = "../../020-excel-design-repository/static-station/Static_Station canopy.xlsx"
wf = openpyxl.load_workbook(src); wv = openpyxl.load_workbook(src, data_only=True)
o = wf["Overall Cases"]
ok=0; bad=[]; ref=[]
def norm(x:str)->str: return x.lower().replace(" ","").replace("=","")
for r in range(8, 34):
    lab = o.cell(r,1).value
    if lab is None: continue
    for c in range(3, 15):
        f = o.cell(r,c).value
        if not (isinstance(f,str) and f.startswith("=")): continue
        m = re.match(r"^='(.+)'!([A-Z]+)(\d+)$", f)
        if not m: ref.append(o.cell(r,c).coordinate); continue
        src_lab = str(wv[m.group(1)].cell(int(m.group(3)),1).value)
        L = norm(str(lab)); S = norm(src_lab)
        if L in S or (L=="rew" and "rec" in S) or (L=="man" and "man" in S) or (L=="mw+cw" and "mw+cw" in S): ok+=1
        else: bad.append((o.cell(r,c).coordinate, lab, src_lab))
print("ok",ok,"ref",ref,"bad",bad)
