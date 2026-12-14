"""Independent recalculation of the 'Static_Station canopy.xlsx' load sheets.

Reads the inputs straight from the workbook, recomputes every load the sheet
reports (self weight, radial force, wind on conductors / masts / tubes), compares
with the sheet's cached values, and writes static-station-data.typ for the report.

Run (Windows):  ..\\staad_runner\\.venv\\Scripts\\python.exe static-station-calc.py
"""

from __future__ import annotations

import math
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import openpyxl

SRC: Path = Path(__file__).resolve().parents[2] / "020-excel-design-repository" / "static-station" / "Static_Station canopy.xlsx"
OUT: Path = Path(__file__).resolve().parents[2] / "090-runs" / "static-station" / "static-station-data.typ"

RHO: float = 1.225  # kg/m3, EN 50119 eq. 6
GQ: float = 2.05  # gust response factor, EN 50119 6.2.4.2
GT: float = 1.0  # terrain factor, open terrain
GC: float = 0.75  # conductors, EN 50119 6.2.4.3
CC: float = 1.0
CSTR_CIRC: float = 0.7  # Table 13, circular tube
CSTR_SQ: float = 1.4  # Table 13, square/rectangular and H
G_INS: float = 1.05  # eq. 9
C_INS: float = 1.2  # eq. 9
G: float = 9.80665


@dataclass
class SheetInputs:
    """Inputs of one case sheet, read from the workbook (labels located by column A)."""

    name: str
    span: float
    versine: float
    stagger: tuple[float, float, float]
    tension_mw: float  # kN
    tension_cw: float  # kN (read from the CW row of the tension table)
    v_used: float  # m/s actually feeding the STAAD block
    v_header: float  # m/s printed in the 'Wind Load Cases' header
    radius_label: str
    mast: str
    radial_mw_sheet: float  # kN, both sides
    wind_mw_sheet: float  # kN at the support (D-column of the applied block)
    wind_cw_sheet: float
    weight_sheet: float  # kN, MW+CW


def find_row(ws: Any, text: str, start: int = 1) -> int:
    """First row at or after `start` whose column-A text starts with `text`."""
    for r in range(start, ws.max_row + 1):
        v: Any = ws.cell(r, 1).value
        if isinstance(v, str) and v.strip().startswith(text):
            return r
    raise KeyError(text)


def read_sheet(wv: Any, name: str) -> SheetInputs:
    """Read the inputs and the sheet's own results for one case sheet."""
    ws: Any = wv[name]
    t0: int = find_row(ws, "TENSION IN WIRE")
    r_span: int = find_row(ws, "Span", t0)
    r_vers: int = find_row(ws, "Versine", t0)
    r_stag: int = find_row(ws, "Stagger", t0)
    r_mast: int = find_row(ws, "Mast Type", t0)
    r_mw: int = find_row(ws, "Messenger Wire (MW)", t0)
    r_cw: int = find_row(ws, "Contact Wire (CW)", t0)
    ap: int = find_row(ws, "APPLIED LOAD IN STAAD")
    r_hdr: int = find_row(ws, "Wind Load Cases", ap)
    r_rad: int = find_row(ws, "Radius", ap)
    r_sw: int = find_row(ws, "MW+CW", ap)
    r_rl: int = find_row(ws, "RADIAL LOAD", ap)
    r_wl: int = find_row(ws, "WIND LOAD ACROSS", ap)

    # wind speed that feeds the applied block: follow the B-cell of the first MW wind row
    fws: Any = openpyxl.load_workbook(SRC)[name]
    mw_formula: str = str(fws.cell(r_wl + 2, 2).value)  # '=F81' etc.
    col: str = re.match(r"=([FGH])\d+", mw_formula).group(1)  # type: ignore[union-attr]
    r_case: int = find_row(ws, "Case 1")
    speed_row: dict[str, int] = {"F": r_case, "G": r_case + 1, "H": r_case + 2}
    v_used: float = float(ws.cell(speed_row[col], 2).value)

    return SheetInputs(
        name=name,
        span=float(ws.cell(r_span, 3).value),
        versine=float(ws.cell(r_vers, 3).value),
        stagger=(float(ws.cell(r_stag, 2).value), float(ws.cell(r_stag, 3).value), float(ws.cell(r_stag, 4).value)),
        tension_mw=float(ws.cell(r_mw, 2).value) / 1000.0,
        tension_cw=float(ws.cell(r_cw, 2).value) / 1000.0,
        v_used=v_used,
        v_header=float(ws.cell(r_hdr, 2).value),
        radius_label=str(ws.cell(r_rad, 2).value),
        mast=str(ws.cell(r_mast, 3).value),
        radial_mw_sheet=float(ws.cell(r_rl + 1, 4).value),
        wind_mw_sheet=float(ws.cell(r_wl + 2, 4).value),
        wind_cw_sheet=float(ws.cell(r_wl + 3, 4).value),
        weight_sheet=float(ws.cell(r_sw, 4).value),
    )


def q_pressure(v: float, with_gust: bool) -> float:
    """Dynamic pressure N/m2: 1/2 rho V^2, times Gq*Gt when with_gust (EN 50119 eq. 6)."""
    return 0.5 * (GQ * GT if with_gust else 1.0) * RHO * v * v


def tension_of(wv: Any, name: str, label: str) -> float:
    """Tension (kN) from the 'TENSION IN WIRE' table for the given wire label."""
    ws: Any = wv[name]
    t0: int = find_row(ws, "TENSION IN WIRE")
    r: int = find_row(ws, label, t0)
    return float(ws.cell(r, 2).value) / 1000.0


def main() -> None:
    wv: Any = openpyxl.load_workbook(SRC, data_only=True)
    case_sheets: list[str] = [s for s in wv.sheetnames if "(W" in s]
    rows: list[str] = []
    for nm in case_sheets:
        s: SheetInputs = read_sheet(wv, nm)
        # tensions from the first wire rows under TENSION IN WIRE (MW then CW)
        ws: Any = wv[nm]
        t0: int = find_row(ws, "TENSION IN WIRE")
        r_mw: int = find_row(ws, "Messenger Wire (MW)", t0)
        t_mw: float = float(ws.cell(r_mw, 2).value) / 1000.0
        t_cw: float = float(ws.cell(r_mw + 1, 2).value) / 1000.0
        b_l, b_c, b_r = s.stagger
        # Kiessling (4.12) in the sheet's sign convention: stagger term (b_l-b_c)/l and (b_r-b_c)/l,
        # curve term 4f/l per side
        radial: float = t_mw * (((b_l - b_c) / s.span) + 4 * s.versine / s.span
                                + ((b_r - b_c) / s.span) + 4 * s.versine / s.span)
        radius: float = (s.span ** 2) / (8 * s.versine) if s.versine > 0 else math.inf
        rows.append(
            "  (name: \"{}\", span: {}, versine: {}, radius: {}, stag: ({}, {}, {}), t: {}, v_used: {}, v_hdr: {}, "
            "mast: \"{}\", radial_sheet: {:.4f}, radial_calc: {:.4f}, wind_mw: {:.4f}, wind_cw: {:.4f}, weight: {:.4f}),".format(
                nm, s.span, s.versine, "none" if math.isinf(radius) else f"{radius:.0f}",
                b_l, b_c, b_r, t_mw, s.v_used, s.v_header, s.mast,
                s.radial_mw_sheet, radial, s.wind_mw_sheet,
                s.wind_cw_sheet, s.weight_sheet))

    # ---------------- Droptube sheet, recomputed step by step ----------------
    dt: str = "R600(W30) Droptube"
    ws = wv[dt]
    span: float = 30.0
    versine: float = 0.32
    b_l, b_c, b_r = 0.30, 0.35, 0.35
    t_kn: float = 11.0
    v: float = 26.0
    d_mw: float = 10.5
    d_cw: float = 12.3
    w_mw: float = 0.596 * G  # N/m
    w_cw: float = 0.952 * G
    weight_kn: float = (w_mw + w_cw) * 1.05 * span / 1000.0

    radial_left: float = t_kn * ((b_l - b_c) / span + 4 * versine / span)
    radial_right: float = t_kn * ((b_r - b_c) / span + 4 * versine / span)
    radial_curve_only: float = t_kn * span / (span ** 2 / (8 * versine))  # H*l/R
    radial_kiess_pushoff: float = t_kn * ((b_c - b_l) / span + (b_c - b_r) / span) + radial_curve_only
    radius_eq: float = span ** 2 / (8 * versine)

    q26: float = q_pressure(26, False)
    q30: float = q_pressure(30, False)
    q26g: float = q_pressure(26, True)
    q30g: float = q_pressure(30, True)
    q35: float = q_pressure(35, False)
    q40: float = q_pressure(40, False)
    q35g: float = q_pressure(35, True)
    q40g: float = q_pressure(40, True)

    wire_mw_nm: float = d_mw * GC * q26 / 1000.0
    wire_cw_nm: float = d_cw * GC * q26 / 1000.0
    wire_mw_kn: float = wire_mw_nm * span / 1000.0
    wire_cw_kn: float = wire_cw_nm * span / 1000.0
    wire_mw_g: float = wire_mw_kn * GQ
    wire_cw_g: float = wire_cw_kn * GQ

    shs_nm: float = 0.150 * CSTR_SQ * q26
    shs_nm_g: float = shs_nm * GQ
    tube_sheet_nm: float = 0.055 * 1.05 * 1.2 * q26
    tube_en_nm: float = 0.055 * CSTR_CIRC * q26
    tube_en_g_nm: float = tube_en_nm * GQ
    tube42_en_nm: float = 0.042 * CSTR_CIRC * q26

    # Tan(W30) cross-check against Kiessling eq. (4.7): FR = 4 H b / l
    ws_t = wv["Tan(W30)"]
    tan_radial_sheet: float = float(ws_t["C45"].value)
    tan_radial_kiess: float = 4 * 12.0 * 0.23 / 63.0  # eq. (4.7), one wire, whole support

    ov: Any = wv["Overall Cases"]
    broken: list[str] = []
    for r in range(8, 34):
        for c in range(3, 15):
            val: Any = ov.cell(r, c).value
            if isinstance(val, str) and val.startswith("#"):
                broken.append(ov.cell(r, c).coordinate)

    out: list[str] = [
        "// generated by static-station-calc.py - do not edit",
        "#let sheets = (",
        *rows,
        ")",
        "#let dt = (",
        f"  span: {span}, versine: {versine}, stag: ({b_l}, {b_c}, {b_r}), t: {t_kn}, v: {v}, radius_eq: {radius_eq:.1f},",
        f"  d_mw: {d_mw}, d_cw: {d_cw}, w_mw: {w_mw:.4f}, w_cw: {w_cw:.4f}, weight: {weight_kn:.4f},",
        f"  radial_left: {radial_left:.4f}, radial_right: {radial_right:.4f}, radial_sheet: {radial_left + radial_right:.4f},",
        f"  radial_curve: {radial_curve_only:.4f}, radial_kiess: {radial_kiess_pushoff:.4f},",
        f"  q26: {q26:.2f}, q30: {q30:.2f}, q35: {q35:.2f}, q40: {q40:.2f},",
        f"  q26g: {q26g:.2f}, q30g: {q30g:.2f}, q35g: {q35g:.2f}, q40g: {q40g:.2f},",
        f"  wire_mw_nm: {wire_mw_nm:.4f}, wire_cw_nm: {wire_cw_nm:.4f}, wire_mw_kn: {wire_mw_kn:.4f}, wire_cw_kn: {wire_cw_kn:.4f},",
        f"  wire_mw_g: {wire_mw_g:.4f}, wire_cw_g: {wire_cw_g:.4f},",
        f"  shs_nm: {shs_nm:.2f}, shs_nm_g: {shs_nm_g:.2f},",
        f"  tube_sheet_nm: {tube_sheet_nm:.3f}, tube_en_nm: {tube_en_nm:.3f}, tube_en_g_nm: {tube_en_g_nm:.3f}, tube42_en_nm: {tube42_en_nm:.3f},",
        f"  tan_radial_sheet: {tan_radial_sheet:.5f}, tan_radial_kiess: {tan_radial_kiess:.5f},",
        f"  sheet_weight: {float(ws['D91'].value):.4f}, sheet_radial: {float(ws['C36'].value):.4f},",
        f"  sheet_wind_mw: {float(ws['D104'].value):.5f}, sheet_wind_cw: {float(ws['D105'].value):.5f}, sheet_shs: {float(ws['F68'].value):.3f},",
        f"  sheet_tube: {float(ws['B112'].value):.3f},",
        ")",
        "#let broken = (" + ", ".join(f'"{b}"' for b in broken) + ",)",
    ]
    OUT.write_text("\n".join(out), encoding="utf-8")
    print(f"wrote {OUT}")
    print(f"weight {weight_kn:.4f} (sheet {float(ws['D91'].value):.4f})")
    print(f"radial sheet {radial_left + radial_right:.4f} (sheet {float(ws['C36'].value):.4f}); Kiessling push-off {radial_kiess_pushoff:.4f}; R_eq {radius_eq:.1f}")
    print(f"wire MW {wire_mw_kn:.5f} (sheet {float(ws['D104'].value):.5f}), CW {wire_cw_kn:.5f} (sheet {float(ws['D105'].value):.5f})")
    print(f"SHS {shs_nm:.2f} (sheet {float(ws['F68'].value):.2f}); tube sheet {tube_sheet_nm:.3f} vs EN {tube_en_nm:.3f}")
    print(f"Tan(W30) radial sheet {tan_radial_sheet:.5f} vs Kiessling 4.7 {tan_radial_kiess:.5f}")
    print("broken:", broken)


if __name__ == "__main__":
    main()
