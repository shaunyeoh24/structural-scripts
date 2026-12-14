"""v5 cable sweep: wires 9 and 11 as BASIC nonlinear cables with a range of installed pretension.

For every case this script
  1. writes   <out>/<case>/Drop Tube Cantilever v5-<case>.std   (from the v4 model),
  2. analyses it in the running STAAD.Pro (PERFORM CABLE ANALYSIS BASIC only),
  3. leaves the .ANL next to the .std, plus forces.json and results.json (hand checks),
and finally writes <out>/summary.csv, summary.json and README.md.

Usage:
    .venv\\Scripts\\python.exe sweep.py "..\\..\\030-staad-pro-models\\drop-tube\\Drop Tube Cantilever v4.std" --out "..\\..\\050-experiments\\v5-cable-sweep"
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import os
import re
import sys
import time
from dataclasses import asdict, dataclass
from pathlib import Path

RUNS_DIR: Path = Path(__file__).resolve().parents[2] / "090-runs" / "drop-tube"
from typing import Any

import extract_forces
import handcheck

# Wire member -> (start node, end node), as in the v4 model.
WIRES: dict[int, tuple[int, int]] = {9: (5, 11), 11: (10, 12)}
CABLE_COMMAND: str = os.environ.get(
    "CABLE_COMMAND", "PERFORM CABLE ANALYSIS BASIC STEPS 40 EQITERATIONS 300 PRINT ALL"
)
SW_CASE: int = 10  # load case 10 = 1.0 SW only (the as-installed state under self weight)


@dataclass(frozen=True)
class Case:
    """One sweep case. tension=None means LENGTH = chord (exact fit, zero preload)."""

    code: str  # folder / file suffix
    tension: float | None  # kN preload given to STAAD (it is NOT the final tension)
    label: str


CASES: list[Case] = [
    Case("T00-exact-fit", None, "LENGTH = chord (zero preload)"),
    Case("T01-0.05kN", 0.05, "TENSION 0.05 kN"),
    Case("T02-0.10kN", 0.10, "TENSION 0.10 kN"),
    Case("T03-0.25kN", 0.25, "TENSION 0.25 kN"),
    Case("T04-0.50kN", 0.50, "TENSION 0.50 kN"),
    Case("T05-1.00kN", 1.00, "TENSION 1.00 kN"),
    Case("T06-2.00kN", 2.00, "TENSION 2.00 kN"),
]


def parse_coords(std_text: str) -> dict[int, tuple[float, float, float]]:
    """Read 'n x y z;' entries from the JOINT COORDINATES block."""
    block: re.Match[str] | None = re.search(
        r"JOINT COORDINATES\n(.*?)\n\s*\n", std_text, re.DOTALL
    )
    if block is None:
        raise ValueError("JOINT COORDINATES block not found")
    out: dict[int, tuple[float, float, float]] = {}
    for m in re.finditer(
        r"(\d+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s*;", block.group(1)
    ):
        out[int(m.group(1))] = (float(m.group(2)), float(m.group(3)), float(m.group(4)))
    return out


def chord_lengths(std_text: str) -> dict[int, float]:
    """Straight-line length of each wire from the joint coordinates (m)."""
    xyz: dict[int, tuple[float, float, float]] = parse_coords(std_text)
    out: dict[int, float] = {}
    for mem, (a, b) in WIRES.items():
        out[mem] = math.dist(xyz[a], xyz[b])
    return out


def interleave_cable_analysis(text: str) -> str:
    """BASIC cable analysis needs: SET NL n, and after EVERY primary load case
    'PERFORM CABLE ANALYSIS BASIC ...' followed by CHANGE (except after the last case).
    """
    lines: list[str] = text.split("\n")
    load_idx: list[int] = [i for i, ln in enumerate(lines) if re.match(r"LOAD \d+\b", ln)]
    perf_idx: list[int] = [i for i, ln in enumerate(lines) if ln.strip() == "PERFORM ANALYSIS PRINT ALL"]
    if not load_idx or len(perf_idx) != 1:
        raise ValueError("expected LOAD cases and exactly one PERFORM ANALYSIS PRINT ALL")
    n_loads: int = len(load_idx)

    def last_data_line(before: int) -> int:
        """Index of the last non-blank, non-comment line before 'before'."""
        j: int = before - 1
        while j >= 0 and (lines[j].strip() == "" or lines[j].lstrip().startswith("*")):
            j -= 1
        return j

    # Final case: swap the original PERFORM line for the cable one (no CHANGE after it).
    lines[perf_idx[0]] = CABLE_COMMAND
    # Earlier cases: insert analysis + CHANGE after each case's data (work from the end).
    for k in range(n_loads - 1, 0, -1):
        at: int = last_data_line(load_idx[k]) + 1
        lines[at:at] = [CABLE_COMMAND, "CHANGE"]
    # SET NL after the title line.
    lines.insert(1, f"SET NL {n_loads}")
    return "\n".join(lines)


def make_v5_text(v4_text: str, case: Case) -> str:
    """Turn the v4 model into a v5 cable case."""
    chords: dict[int, float] = chord_lengths(v4_text)
    spec: list[str] = []
    for mem in WIRES:
        if case.tension is None:
            spec.append(f"{mem} LENGTH {chords[mem]:.5f}")
        else:
            spec.append(f"{mem} TENSION {case.tension:g}")
    cable_block: str = (
        "*=============================================================================\n"
        "* CABLE MEMBERS (v5)\n"
        "*=============================================================================\n"
        f"* Sweep case {case.code}: {case.label}\n"
        "* Wires 9 and 11 are BASIC nonlinear cables (no Advanced licence needed).\n"
        "* TENSION is a preload used to set the unstressed length; it is NOT the final\n"
        "* tension. LENGTH = chord means an exact fit with no preload.\n"
        "*-----------------------------------------------------------------------------\n"
        "MEMBER CABLE\n" + "\n".join(spec) + "\n"
    )
    new_text, n_sub = re.subn(
        r"\*=+\n\* TENSION-ONLY MEMBERS\n\*=+\n.*?MEMBER TENSION\n9 11\n",
        lambda _m: cable_block,
        v4_text,
        count=1,
        flags=re.DOTALL,
    )
    if n_sub != 1:
        raise ValueError("TENSION-ONLY block not found in the v4 model")
    new_text = interleave_cable_analysis(new_text)
    new_text = new_text.replace(
        "START JOB INFORMATION",
        f"* v5 cable sweep case {case.code} ({case.label}); derived from v4\nSTART JOB INFORMATION",
        1,
    )
    return new_text


def wire_tension_sw(forces: dict[str, Any], member: int) -> float:
    """Wire tension (kN) under self weight only (LC 10): the as-installed state."""
    for m in forces["members"]:
        if m["member"] == member:
            sts: list[dict[str, Any]] = m["stations"][str(SW_CASE)]
            return max(-s["axial"] for s in sts)
    raise KeyError(member)


def summarise_case(case_dir: Path, case: Case, seconds: float) -> dict[str, Any]:
    """Collect the headline numbers of one case from its forces.json / results.json."""
    forces: dict[str, Any] = json.loads((case_dir / "forces.json").read_text(encoding="utf-8"))
    results: dict[str, Any] = json.loads((case_dir / "results.json").read_text(encoding="utf-8"))
    members: list[dict[str, Any]] = results["members"]
    tubes: list[dict[str, Any]] = [m for m in members if m["section"].startswith("55")]
    worst: dict[str, Any] = max(tubes, key=lambda m: m["utilisation"])
    wires: dict[int, dict[str, Any]] = {m["member"]: m for m in members if m["member"] in WIRES}
    row: dict[str, Any] = {
        "case": case.code,
        "input": case.label,
        "tension_input_kN": case.tension if case.tension is not None else 0.0,
        "analysis": forces["analysis"]["return_string"],
        "errors": forces["analysis"]["n_errors"],
        "warnings": forces["analysis"]["n_warnings"],
        "seconds": round(seconds, 1),
        "tube_max_util": round(worst["utilisation"], 3),
        "tube_max_member": worst["member"],
        "tube_max_uls": worst["governing_lc"],
    }
    for w in WIRES:
        sw: float = wire_tension_sw(forces, w)
        n_slack: int = sum(1 for r in wires[w]["lc_table"] if r["wire_active"] is False)
        row[f"w{w}_T_selfweight_kN"] = round(sw, 3)
        row[f"w{w}_T_ULSmax_kN"] = round(max(r["n_tens_max"] for r in wires[w]["lc_table"]), 3)
        row[f"w{w}_util"] = round(wires[w]["utilisation"], 3)
        row[f"w{w}_slack_ULS"] = f"{n_slack}/{len(handcheck.ULS_CASES)}"
    return row


def write_readme(out: Path, rows: list[dict[str, Any]], ref: dict[str, Any] | None) -> None:
    """Human-readable index of the sweep."""
    lines: list[str] = [
        "# v5 cable sweep",
        "",
        "Wires 9 and 11 modelled as BASIC nonlinear cables (`PERFORM CABLE ANALYSIS BASIC`) with",
        "a range of preload. `TENSION` is a preload used to set the unstressed length, not the",
        "final tension; the final tension under self weight is in the table (as-installed state).",
        "Each case folder holds the `.std`, the `.ANL` and the extracted/hand-check JSON.",
        "",
        "| Case | Input | W9 T @SW (kN) | W11 T @SW (kN) | W9 slack (ULS) | W11 slack (ULS) |"
        " Max tube util | Governing | W9 util | W11 util | Errors/Warn |",
        "|---|---|---|---|---|---|---|---|---|---|---|",
    ]
    if ref is not None:
        lines.append(
            f"| v4 reference | tension-only truss, no preload | {ref['w9_T_selfweight_kN']} | "
            f"{ref['w11_T_selfweight_kN']} | {ref['w9_slack_ULS']} | {ref['w11_slack_ULS']} | "
            f"{ref['tube_max_util']} | m{ref['tube_max_member']} ULS{ref['tube_max_uls']} | "
            f"{ref['w9_util']} | {ref['w11_util']} | 0/0 |"
        )
    for r in rows:
        lines.append(
            f"| {r['case']} | {r['input']} | {r['w9_T_selfweight_kN']} | {r['w11_T_selfweight_kN']} | "
            f"{r['w9_slack_ULS']} | {r['w11_slack_ULS']} | {r['tube_max_util']} | "
            f"m{r['tube_max_member']} ULS{r['tube_max_uls']} | {r['w9_util']} | {r['w11_util']} | "
            f"{r['errors']}/{r['warnings']} |"
        )
    lines += [
        "",
        "Wire strength used for wire utilisation is ASSUMED (fu = 500 N/mm2, gamma_M = 1.5).",
        "A wire is counted as slack when its tension is below 0.01 kN.",
        "",
        "## Layout",
        "```",
        "v5-cable-sweep/",
        "  README.md, summary.csv, summary.json",
        "  <case>/Drop Tube Cantilever v5-<case>.std, .ANL, forces.json, results.json",
        "```",
    ]
    (out / "README.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main(argv: list[str]) -> int:
    parser: argparse.ArgumentParser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("v4_std", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--only", nargs="*", default=None, help="case codes to run (default all)")
    args: argparse.Namespace = parser.parse_args(argv)

    v4: Path = args.v4_std.resolve()
    v4_text: str = v4.read_text(encoding="utf-8")
    out: Path = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)

    rows: list[dict[str, Any]] = []
    for case in CASES:
        if args.only and case.code not in args.only:
            continue
        case_dir: Path = out / case.code
        case_dir.mkdir(parents=True, exist_ok=True)
        std: Path = case_dir / f"Drop Tube Cantilever v5-{case.code}.std"
        std.write_text(make_v5_text(v4_text, case), encoding="utf-8")
        print(f"\n=== {case.code}: {case.label}", flush=True)
        t0: float = time.monotonic()
        try:
            extract_forces.main(
                [str(std), "--work-dir", str(case_dir), "--out", str(case_dir / "forces.json")]
            )
            handcheck.main([str(case_dir / "forces.json"), str(case_dir / "results.json")])
        except Exception as exc:  # noqa: BLE001 - keep sweeping, record the failure
            print(f"FAILED {case.code}: {exc!r}", flush=True)
            (case_dir / "FAILED.txt").write_text(repr(exc), encoding="utf-8")
            continue
        rows.append(summarise_case(case_dir, case, time.monotonic() - t0))

    # v4 reference row from the existing tension-only run (if present)
    ref: dict[str, Any] | None = None
    ref_dir: Path = RUNS_DIR
    if (ref_dir / "forces.json").exists() and (ref_dir / "results.json").exists():
        ref = summarise_case(ref_dir, Case("v4-reference", None, "tension-only truss"), 0.0)
        ref["input"] = "tension-only truss, no preload"

    if rows:
        keys: list[str] = list(rows[0].keys())
        with (out / "summary.csv").open("w", newline="", encoding="utf-8") as fh:
            w: csv.DictWriter[str] = csv.DictWriter(fh, fieldnames=keys)
            w.writeheader()
            if ref is not None:
                w.writerow(ref)
            w.writerows(rows)
        (out / "summary.json").write_text(
            json.dumps({"reference_v4": ref, "cases": rows}, indent=1), encoding="utf-8"
        )
        write_readme(out, rows, ref)
        print(f"\nSummary written to {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
