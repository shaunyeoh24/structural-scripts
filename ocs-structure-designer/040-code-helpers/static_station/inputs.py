import openpyxl
src = "../../020-excel-design-repository/static-station/Static_Station canopy.xlsx"
wf = openpyxl.load_workbook(src); wv = openpyxl.load_workbook(src, data_only=True)
sheets = [s for s in wf.sheetnames if "(W" in s]
def find(ws, text, start=1):
    for r in range(start, ws.max_row+1):
        v = ws.cell(r,1).value
        if isinstance(v,str) and v.strip().startswith(text): return r
    return None
for name in sheets:
    f, v = wf[name], wv[name]
    out = {}
    r = find(f,"Span"); out["span"]=[v.cell(r,c).value for c in (2,3,4)]
    r = find(f,"Versine"); out["vers"]=[v.cell(r,c).value for c in (2,3,4)]
    r = find(f,"Stagger"); out["stag"]=[v.cell(r,c).value for c in (2,3,4)]
    r = find(f,"Mast offset"); out["off"]=[v.cell(r,c).value for c in (2,3,4)]
    r = find(f,"Messenger Wire (MW)", find(f,"TENSION IN WIRE")); out["T_MW"]=v.cell(r+0,2).value
    r = find(f,"Contact Wire (CW)", find(f,"TENSION IN WIRE")); out["T_CW"]=v.cell(r,2).value
    rr = find(f,"Case 1"); out["case1"]=(v.cell(rr,2).value, f.cell(rr,3).value)
    rr = find(f,"Wind Load Cases"); out["hdr"]=(v.cell(rr,2).value,)
    rr = find(f,"Radius"); out["radius"]=v.cell(rr,2).value
    mt = find(f,"Mast Type", find(f,"TENSION IN WIRE")); out["mast"]=v.cell(mt,3).value
    print(name); [print("   ",k,val) for k,val in out.items()]
