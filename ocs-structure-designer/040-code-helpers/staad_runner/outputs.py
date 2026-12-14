"""Reactions table (Fx..Mz, unfactored) and automated STAAD view snapshots.

Usage (STAAD.Pro must be running):
    python outputs.py reactions "../../030-staad-pro-models/drop-tube/Drop Tube Cantilever v8.std"
    python outputs.py snapshots "../../030-staad-pro-models/drop-tube/Drop Tube Cantilever v8.std" --out ../../090-runs/drop-tube/snapshots

Reactions follow the 'MAX. LOADS (WITHOUT SAFETY FACTORS)' layout of the drop-tube
report: STATIC | WIND ACROSS | WIND ALONG | TOTAL, TOTAL = |static| + |across| + |along|.
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import time
from dataclasses import asdict, dataclass
from pathlib import Path

RUNS_DIR: Path = Path(__file__).resolve().parents[2] / "090-runs" / "drop-tube"
from typing import Any

from run_staad import run_analysis

# Unfactored combination cases in the v4 model.
CASE_STATIC: int = 11  # 1.0 SW + 1.0 RL
CASE_ACROSS: int = 12  # 1.0 SW + 1.0 RL + 1.0 WL across
CASE_ALONG: int = 13  # 1.0 SW + 1.0 RL + 1.0 WL along
SUPPORT_NODE: int = 4

FORCE_TO_KN: dict[str, float] = {"English": 4.4482216, "Metric": 1.0}
MOMENT_TO_KNM: dict[str, float] = {"English": 0.1129848, "Metric": 1.0}

# STAAD global (X across, Y up, Z along) -> report axes (x across, y along, z vertical).
#   report Fx = STAAD FX, Fy = STAAD FZ, Fz = STAAD FY ; same for moments.
STAAD_TO_REPORT: tuple[int, int, int] = (0, 2, 1)

REPORT_ROWS: list[str] = ["Fx", "Fy", "Fz", "Mx", "My", "Mz"]


@dataclass
class Reaction:
    case: int
    staad: list[float]  # FX FY FZ MX MY MZ, kN / kN.m, STAAD global axes

    def report_axes(self) -> list[float]:
        f: list[float] = self.staad[:3]
        m: list[float] = self.staad[3:]
        o: tuple[int, int, int] = STAAD_TO_REPORT
        return [f[o[0]], f[o[1]], f[o[2]], m[o[0]], m[o[1]], m[o[2]]]


def get_reaction(staad: Any, node: int, case: int, force_f: float, moment_f: float) -> Reaction:
    raw: list[float] = [float(v) for v in staad.Output.GetSupportReactions(node, case)]
    conv: list[float] = [v * force_f for v in raw[:3]] + [v * moment_f for v in raw[3:]]
    return Reaction(case=case, staad=conv)


def reactions_main(args: argparse.Namespace) -> int:
    original: Path = args.std.resolve()
    work_dir: Path = args.work_dir.resolve()
    work_dir.mkdir(parents=True, exist_ok=True)
    work_std: Path = work_dir / original.name
    if work_std.resolve() != original:
        shutil.copy2(original, work_std)
    staad: Any = run_analysis(work_std, 300.0)
    try:
        unit: str = str(staad.GetBaseUnit())
        ff: float = FORCE_TO_KN.get(unit, 1.0)
        mf: float = MOMENT_TO_KNM.get(unit, 1.0)
        cases: list[int] = [int(c) for c in staad.Load.GetPrimaryLoadCaseNumbers()]
        rx: dict[int, Reaction] = {c: get_reaction(staad, SUPPORT_NODE, c, ff, mf) for c in cases}
    finally:
        staad.CloseSTAADFile()

    static: list[float] = rx[CASE_STATIC].report_axes()
    across: list[float] = [a - b for a, b in zip(rx[CASE_ACROSS].report_axes(), static)]
    along: list[float] = [a - b for a, b in zip(rx[CASE_ALONG].report_axes(), static)]
    total: list[float] = [abs(s) + abs(a) + abs(b) for s, a, b in zip(static, across, along)]

    rows: list[dict[str, Any]] = []
    for i, name in enumerate(REPORT_ROWS):
        rows.append({"row": name, "static": static[i], "across": across[i], "along": along[i], "total": total[i]})

    unit_of: list[str] = ["kN"] * 3 + ["kNm"] * 3
    lines: list[str] = [
        f"Reactions at node {SUPPORT_NODE}, unfactored (cases {CASE_STATIC}/{CASE_ACROSS}/{CASE_ALONG})",
        "Report axes: x across track, y along track, z vertical (STAAD X, Z, Y).",
        f"{'':4} {'STATIC':>10} {'WIND ACROSS':>12} {'WIND ALONG':>11} {'TOTAL':>10}",
    ]
    for r, u in zip(rows, unit_of):
        lines.append(
            f"{r['row']:4} {r['static']:+10.3f} {r['across']:+12.3f} {r['along']:+11.3f} {r['total']:10.3f}  {u}"
        )
    text: str = "\n".join(lines)
    print(text)

    payload: dict[str, Any] = {
        "node": SUPPORT_NODE,
        "cases": {"static": CASE_STATIC, "across": CASE_ACROSS, "along": CASE_ALONG},
        "rows": rows,
        "all_cases_staad_axes": {str(c): asdict(r) for c, r in rx.items()},
    }
    (work_dir / "reactions.json").write_text(json.dumps(payload, indent=2), encoding="utf-8")
    (work_dir / "reactions_table.txt").write_text(text + "\n", encoding="utf-8")
    return 0


# ---------------------------------------------------------------- snapshots
def snapshots_main(args: argparse.Namespace) -> int:
    original: Path = args.std.resolve()
    work_dir: Path = args.work_dir.resolve()
    out_dir: Path = args.out.resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    work_std: Path = work_dir / original.name
    if work_std.resolve() != original:
        shutil.copy2(original, work_std)
    staad: Any = run_analysis(work_std, 300.0)
    view: Any = staad.View
    done: list[str] = []

    def snap(name: str) -> None:
        # ExportView / CopyPicture fail in this STAAD build (-1 / garbage), so grab the window.
        view.RefreshView()
        time.sleep(3.5)  # let STAAD finish redrawing before the grab
        target: Path = out_dir / f"{name}.png"
        res: subprocess.CompletedProcess[str] = subprocess.run(
            ["powershell", "-STA", "-NoProfile", "-File", str(Path(__file__).resolve().parent / "winshot.ps1"),
             "-Out", str(target)],
            capture_output=True, text=True,
        )
        done.append(f"{name}: {res.stdout.strip() or res.stderr.strip()}")

    try:
        view.SetInterfaceMode(0)  # modeling mode: shows input (sections, loads)
        view.SetDiagramMode(9, True, False)  # full 3D section
        view.SetLabel(7, True)  # member section labels
        view.SetLabel(1, True)  # member numbers
        view.SetLabel(0, True)  # node numbers
        view.ShowIsometric()
        view.ZoomAll()
        snap("01_model_isometric")
        view.ShowFront()
        snap("02_model_front")
        view.ShowPlan()
        snap("03_model_plan")

        for lc in (args.load_cases or []):
            staad.Load.SetLoadActive(lc)
            view.SetDiagramMode(0, True, False)  # load arrows
            view.SetLabel(8, True)  # load values
            view.ShowIsometric()
            snap(f"10_loads_LC{lc:02d}_iso")
            view.SetDiagramMode(0, False, False)
            view.SetLabel(8, False)
    finally:
        staad.CloseSTAADFile()
    print("\n".join(done))
    return 0


def main(argv: list[str]) -> int:
    p: argparse.ArgumentParser = argparse.ArgumentParser(description=__doc__)
    sub: Any = p.add_subparsers(dest="cmd", required=True)
    for name in ("reactions", "snapshots"):
        sp: argparse.ArgumentParser = sub.add_parser(name)
        sp.add_argument("std", type=Path)
        sp.add_argument("--work-dir", type=Path, default=RUNS_DIR)
        if name == "snapshots":
            sp.add_argument("--out", type=Path, default=RUNS_DIR / "snapshots")
            sp.add_argument("--load-cases", type=int, nargs="*", default=[])
    args: argparse.Namespace = p.parse_args(argv)
    return reactions_main(args) if args.cmd == "reactions" else snapshots_main(args)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
