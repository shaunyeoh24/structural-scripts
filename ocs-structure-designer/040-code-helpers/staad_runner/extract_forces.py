"""Analyse a .std in STAAD and dump geometry + member forces/deflections to JSON.

The JSON is the input to handcheck.py. Forces are in STAAD's local member axes
(kN, kN.m, metres) exactly as returned by OpenSTAAD.

Usage:
    .venv\\Scripts\\python.exe extract_forces.py "..\\..\\030-staad-pro-models\\drop-tube\\Drop Tube Cantilever v4.std" --out work\\forces.json
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
from dataclasses import asdict, dataclass, field
from pathlib import Path

RUNS_DIR: Path = Path(__file__).resolve().parents[2] / "090-runs" / "drop-tube"
from typing import Any

from run_staad import DesignResult, find_anl, parse_anl, run_analysis

N_STATIONS: int = 9  # stations per member: 0, L/8, ... L

RE_LOAD_TITLE: re.Pattern[str] = re.compile(
    r"^\s*LOAD\s+(?:COMB(?:INATION)?\s+(\d+)\s+|(\d+)\s+(?:LOADTYPE\s+\w+\s+)?TITLE\s+)(.*?)\s*$", re.IGNORECASE
)


@dataclass
class Station:
    """Section forces at one distance along a member (local axes)."""

    distance: float  # m from start node
    axial: float  # kN (STAAD sign: see sign_convention in JSON)
    shear_y: float
    shear_z: float
    torsion: float  # kN.m
    moment_y: float
    moment_z: float
    defl_y: float | None  # local transverse deflection, m
    defl_z: float | None


@dataclass
class MemberData:
    """Geometry and per-load-case stations of one member."""

    member: int
    start_node: int
    end_node: int
    length: float  # m
    stations: dict[int, list[Station]] = field(default_factory=dict)  # lc -> stations
    end_forces: dict[int, dict[str, list[float]]] = field(default_factory=dict)


def parse_load_titles(std_text: str) -> dict[int, str]:
    """Read 'LOAD n ... TITLE xxx' lines from the .std."""
    titles: dict[int, str] = {}
    for line in std_text.splitlines():
        m: re.Match[str] | None = RE_LOAD_TITLE.match(line)
        if m is not None:
            titles[int(m.group(1) or m.group(2))] = m.group(3)
    return titles


def node_xyz(staad: Any, node: int) -> tuple[float, float, float]:
    """Coordinates of a node as a typed tuple."""
    c: Any = staad.Geometry.GetNodeCoordinates(node)
    return (float(c[0]), float(c[1]), float(c[2]))


@dataclass(frozen=True)
class UnitFactors:
    """Multipliers from OpenSTAAD base units to m, kN, kN.m."""

    length: float
    force: float
    moment: float
    name: str


# OpenSTAAD returns English files in inch/kip and Metric files in m/kN.
UNITS_ENGLISH: UnitFactors = UnitFactors(0.0254, 4.4482216152605, 0.1129848290276, "English (in, kip)")
UNITS_METRIC: UnitFactors = UnitFactors(1.0, 1.0, 1.0, "Metric (m, kN)")


def unit_factors(base_unit: str) -> UnitFactors:
    """Pick conversion factors from GetBaseUnit()'s 'English' / 'Metric'."""
    return UNITS_ENGLISH if base_unit == "English" else UNITS_METRIC


def build_member(
    staad: Any, member: int, load_cases: list[int], u: UnitFactors
) -> MemberData:
    """Collect geometry and forces for one member over all load cases (converted to m, kN)."""
    inc: Any = staad.Geometry.GetMemberIncidence(member)
    n1: int = int(inc[0])
    n2: int = int(inc[1])
    p1: tuple[float, float, float] = node_xyz(staad, n1)
    p2: tuple[float, float, float] = node_xyz(staad, n2)
    length_base: float = sum((a - b) ** 2 for a, b in zip(p1, p2)) ** 0.5
    length: float = length_base * u.length
    md: MemberData = MemberData(member=member, start_node=n1, end_node=n2, length=length)

    for lc in load_cases:
        stations: list[Station] = []
        for i in range(N_STATIONS):
            d_base: float = length_base * i / (N_STATIONS - 1)
            f: list[float] = list(
                staad.Output.GetIntermediateMemberForcesAtDistance(member, d_base, lc)
            )
            dy: float | None
            dz: float | None
            try:
                dyz: Any = staad.Output.GetIntermediateDeflectionAtDistance(member, d_base, lc)
                dy, dz = float(dyz[0]) * u.length, float(dyz[1]) * u.length
            except Exception:  # noqa: BLE001 - deflection is supplementary
                dy, dz = None, None
            stations.append(
                Station(
                    distance=d_base * u.length,
                    axial=f[0] * u.force,
                    shear_y=f[1] * u.force,
                    shear_z=f[2] * u.force,
                    torsion=f[3] * u.moment,
                    moment_y=f[4] * u.moment,
                    moment_z=f[5] * u.moment,
                    defl_y=dy,
                    defl_z=dz,
                )
            )
        md.stations[lc] = stations

        def conv(vals: Any) -> list[float]:
            v: list[float] = [float(x) for x in vals]
            return [x * u.force for x in v[:3]] + [x * u.moment for x in v[3:]]

        md.end_forces[lc] = {
            "start": conv(staad.Output.GetMemberEndForces(member, 0, lc, 0)),
            "end": conv(staad.Output.GetMemberEndForces(member, 1, lc, 0)),
        }
    return md


def main(argv: list[str]) -> int:
    parser: argparse.ArgumentParser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("std", type=Path)
    parser.add_argument("--work-dir", type=Path, default=RUNS_DIR)
    parser.add_argument("--out", type=Path, default=RUNS_DIR / "forces.json")
    parser.add_argument("--timeout", type=float, default=300.0)
    args: argparse.Namespace = parser.parse_args(argv)

    original: Path = args.std.resolve()
    work_dir: Path = args.work_dir.resolve()
    work_dir.mkdir(parents=True, exist_ok=True)
    work_std: Path = work_dir / original.name
    for stale in work_dir.glob(original.stem + ".*"):
        if stale.suffix.lower() != ".std":
            try:
                stale.unlink()
            except OSError:
                pass
    if work_std.resolve() != original:
        shutil.copy2(original, work_std)

    staad: Any = run_analysis(work_std, args.timeout)
    try:
        status: dict[str, Any] = staad.GetAnalysisStatus(str(work_std))
        errors: list[str] = list(staad.GetAnalysisErrorMessages(str(work_std)))
        warnings: list[str] = list(staad.GetAnalysisWarningMessages(str(work_std)))
        members: list[int] = [int(m) for m in staad.Geometry.GetBeamList()]
        load_cases: list[int] = sorted(
            [int(c) for c in staad.Load.GetPrimaryLoadCaseNumbers()]
            + [int(c) for c in staad.Load.GetLoadCombinationCaseNumbers()]
        )
        base_unit: str = str(staad.GetBaseUnit())
        units: UnitFactors = unit_factors(base_unit)
        data: list[MemberData] = [build_member(staad, m, load_cases, units) for m in members]
    finally:
        staad.CloseSTAADFile()

    anl: Path | None = find_anl(work_std)
    mast_checks: list[DesignResult] = []
    tc_iterations: dict[int, int] = {}
    if anl is not None:
        _tc, _disp, designs, _problems = parse_anl(
            anl.read_text(encoding="utf-8", errors="replace")
        )
        tc_iterations = _tc
        mast_checks = designs

    payload: dict[str, Any] = {
        "std_file": original.name,
        "analysis": {
            "return_string": status.get("ReturnString"),
            "n_errors": status.get("NoOfErrors"),
            "n_warnings": status.get("NoOfWarnings"),
            "errors": errors,
            "warnings": warnings,
        },
        "units": {"length": "m", "force": "kN", "moment": "kN.m"},
        "converted_from": units.name,
        "sign_convention": "axial: positive = compression, negative = tension (STAAD local axes)",
        "load_cases": {
            str(lc): parse_load_titles(work_std.read_text(encoding="utf-8")).get(lc, f"LC {lc}")
            for lc in load_cases
        },
        "tension_iterations": {str(k): v for k, v in tc_iterations.items()},
        "staad_code_checks": [asdict(d) for d in mast_checks],
        "members": [asdict(m) for m in data],
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(payload, indent=1), encoding="utf-8")
    print(
        f"OK: {len(data)} members x {len(load_cases)} load cases -> {args.out}\n"
        f"analysis: {status.get('ReturnString')} "
        f"(errors={status.get('NoOfErrors')}, warnings={status.get('NoOfWarnings')})"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
