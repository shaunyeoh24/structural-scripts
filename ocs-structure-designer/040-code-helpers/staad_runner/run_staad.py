"""Run a STAAD.Pro .std file through OpenSTAAD and summarise the .ANL output.

Workflow
--------
1. Copy the .std into a work folder (the original is never analysed in place).
2. Attach to the running STAAD.Pro, open the copy, run the analysis, wait.
3. Report analysis errors/warnings, then parse the .ANL for:
   - max displacements per load case
   - tension/compression iteration notes
   - which design code STAAD actually used, and the code-check results
4. Optionally read axial end forces of chosen members (e.g. the wires) via the API.

Usage (from the staad-runner folder):
    .venv\\Scripts\\python.exe run_staad.py "..\\..\\030-staad-pro-models\\drop-tube\\Drop Tube Cantilever v3.std" --members 9 11
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
import time
from dataclasses import asdict, dataclass, field
from pathlib import Path

RUNS_DIR: Path = Path(__file__).resolve().parents[2] / "090-runs" / "drop-tube"
from typing import Any

from openstaadpy import os_analytical

# --------------------------------------------------------------------------- #
# Result containers
# --------------------------------------------------------------------------- #


@dataclass
class DisplacementMax:
    """Largest nodal displacement in one load case (units as printed in the .ANL)."""

    load_case: int
    values: dict[str, float] = field(default_factory=dict)  # "X" -> value
    nodes: dict[str, int] = field(default_factory=dict)  # "X" -> node number


@dataclass
class DesignResult:
    """One line of a STAAD code-check table."""

    member: int
    section: str
    status: str  # "PASS" | "FAIL"
    clause: str
    ratio: float
    load_case: int
    code: str  # code banner that was active for this table


@dataclass
class EndForce:
    """Member end forces for one load case, from the OpenSTAAD output API."""

    member: int
    load_case: int
    start: list[float]  # FX, FY, FZ, MX, MY, MZ
    end: list[float]


@dataclass
class RunSummary:
    """Everything the runner learned from one analysis run."""

    std_path: str
    anl_path: str | None
    return_value: int | None
    return_string: str | None
    n_errors: int
    n_warnings: int
    errors: list[str]
    warnings: list[str]
    tension_iterations: dict[int, int]  # load case -> iterations to converge
    max_displacements: list[DisplacementMax]
    design_results: list[DesignResult]
    end_forces: list[EndForce]
    anl_error_lines: list[str]  # ERROR / WARNING lines grepped from the .ANL


# --------------------------------------------------------------------------- #
# .ANL parsing
# --------------------------------------------------------------------------- #

RE_DISP_HEADER: re.Pattern[str] = re.compile(
    r"MAXIMUM DISPLACEMENTS.*\(LOADING\s+(\d+)\)"
)
RE_DISP_LINE: re.Pattern[str] = re.compile(
    r"^\s*(X|Y|Z|RX|RY|RZ)\s*=\s*([-+0-9.]+(?:[Ee][-+]?\d+)?)\s+(\d+)\s*$"
)
RE_TC_NOTE: re.Pattern[str] = re.compile(
    r"Tension/Compression converged after\s+(\d+)\s+iterations, Case=\s*(\d+)"
)
RE_CODE_BANNER: re.Pattern[str] = re.compile(
    r"STAAD\.PRO CODE CHECKING\s*-\s*(.+?)\s*$", re.IGNORECASE
)
RE_DESIGN_MEMBER: re.Pattern[str] = re.compile(r"^\s*\*?\s*(\d+)\s+ST\s+(\S+)")
RE_DESIGN_RESULT: re.Pattern[str] = re.compile(
    r"^\s*(PASS|FAIL)\s+(\S+)\s+([0-9.]+)\s+(\d+)\s*$"
)
RE_PROBLEM: re.Pattern[str] = re.compile(
    r"\*\*\*WARNING|ERROR|INSTABILITY|SINGULAR|UNSTABLE", re.IGNORECASE
)


def parse_anl(anl_text: str) -> tuple[
    dict[int, int], list[DisplacementMax], list[DesignResult], list[str]
]:
    """Parse the pieces of the .ANL file we care about."""
    lines: list[str] = anl_text.splitlines()
    tc_iterations: dict[int, int] = {}
    displacements: list[DisplacementMax] = []
    designs: list[DesignResult] = []
    problems: list[str] = []

    current_code: str = "unknown"
    current_disp: DisplacementMax | None = None
    pending_member: tuple[int, str] | None = None

    for line in lines:
        m_tc: re.Match[str] | None = RE_TC_NOTE.search(line)
        if m_tc is not None:
            tc_iterations[int(m_tc.group(2))] = int(m_tc.group(1))

        m_hdr: re.Match[str] | None = RE_DISP_HEADER.search(line)
        if m_hdr is not None:
            current_disp = DisplacementMax(load_case=int(m_hdr.group(1)))
            displacements.append(current_disp)
            continue
        if current_disp is not None:
            m_dl: re.Match[str] | None = RE_DISP_LINE.match(line)
            if m_dl is not None:
                current_disp.values[m_dl.group(1)] = float(m_dl.group(2))
                current_disp.nodes[m_dl.group(1)] = int(m_dl.group(3))
                if m_dl.group(1) == "RZ":
                    current_disp = None
                continue

        m_code: re.Match[str] | None = RE_CODE_BANNER.search(line)
        if m_code is not None:
            current_code = m_code.group(1)

        m_mem: re.Match[str] | None = RE_DESIGN_MEMBER.match(line)
        if m_mem is not None:
            pending_member = (int(m_mem.group(1)), m_mem.group(2))
            continue
        if pending_member is not None:
            m_res: re.Match[str] | None = RE_DESIGN_RESULT.match(line)
            if m_res is not None:
                designs.append(
                    DesignResult(
                        member=pending_member[0],
                        section=pending_member[1],
                        status=m_res.group(1),
                        clause=m_res.group(2),
                        ratio=float(m_res.group(3)),
                        load_case=int(m_res.group(4)),
                        code=current_code,
                    )
                )
                pending_member = None

        if RE_PROBLEM.search(line) and "NOT BEEN" not in line:
            stripped: str = line.strip()
            if stripped and stripped not in problems:
                problems.append(stripped)

    return tc_iterations, displacements, designs, problems


def find_anl(std_path: Path) -> Path | None:
    """STAAD writes <name>.anl next to the .std (extension case varies)."""
    for candidate in std_path.parent.iterdir():
        if candidate.stem.lower() == std_path.stem.lower() and candidate.suffix.lower() == ".anl":
            return candidate
    return None


# --------------------------------------------------------------------------- #
# STAAD driver
# --------------------------------------------------------------------------- #


def run_analysis(work_std: Path, timeout_s: float) -> Any:
    """Open the file in the running STAAD, analyse it, wait, and return the root object."""
    staad: Any = os_analytical.connect()
    if staad is None:
        raise RuntimeError(
            "Could not attach to STAAD.Pro. Start STAAD.Pro first (no model needs to be open)."
        )

    staad.SetSilentMode(True)
    staad.OpenSTAADFile(str(work_std))

    status: int = staad.AnalyzeEx(1, 1, 1)  # silent, hidden, wait
    if status < 0:
        raise RuntimeError(f"AnalyzeEx returned error code {status}")

    started: float = time.monotonic()
    while staad.IsAnalyzing():
        if time.monotonic() - started > timeout_s:
            raise TimeoutError(f"Analysis still running after {timeout_s:.0f} s")
        time.sleep(0.25)
    return staad


def read_end_forces(staad: Any, members: list[int], local: int) -> list[EndForce]:
    """Read start/end forces of the given members for every primary load case."""
    out: list[EndForce] = []
    load_cases: list[int] = list(staad.Load.GetPrimaryLoadCaseNumbers())
    for lc in load_cases:
        for mem in members:
            start: list[float] = list(staad.Output.GetMemberEndForces(mem, 0, lc, local))
            end: list[float] = list(staad.Output.GetMemberEndForces(mem, 1, lc, local))
            out.append(EndForce(member=mem, load_case=lc, start=start, end=end))
    return out


def summarise(
    original: Path, work_std: Path, staad: Any, members: list[int], local: int
) -> RunSummary:
    """Collect API status plus parsed .ANL results into a RunSummary."""
    st: dict[str, Any] = staad.GetAnalysisStatus(str(work_std))
    errors: list[str] = list(staad.GetAnalysisErrorMessages(str(work_std)))
    warnings: list[str] = list(staad.GetAnalysisWarningMessages(str(work_std)))

    anl: Path | None = find_anl(work_std)
    tc: dict[int, int] = {}
    disps: list[DisplacementMax] = []
    designs: list[DesignResult] = []
    problems: list[str] = []
    if anl is not None:
        text: str = anl.read_text(encoding="utf-8", errors="replace")
        tc, disps, designs, problems = parse_anl(text)

    forces: list[EndForce] = read_end_forces(staad, members, local) if members else []

    return RunSummary(
        std_path=str(original),
        anl_path=str(anl) if anl is not None else None,
        return_value=st.get("ReturnValue"),
        return_string=st.get("ReturnString"),
        n_errors=int(st.get("NoOfErrors", 0)),
        n_warnings=int(st.get("NoOfWarnings", 0)),
        errors=errors,
        warnings=warnings,
        tension_iterations=tc,
        max_displacements=disps,
        design_results=designs,
        end_forces=forces,
        anl_error_lines=problems,
    )


def main(argv: list[str]) -> int:
    parser: argparse.ArgumentParser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("std", type=Path, help="Path to the .std file to analyse")
    parser.add_argument(
        "--work-dir",
        type=Path,
        default=RUNS_DIR,
        help="Folder where the .std copy is analysed (default: <project>/090-runs/drop-tube)",
    )
    parser.add_argument("--timeout", type=float, default=300.0, help="Seconds to wait")
    parser.add_argument(
        "--members", type=int, nargs="*", default=[], help="Members to dump end forces for"
    )
    parser.add_argument(
        "--local",
        type=int,
        default=0,
        choices=(0, 1),
        help="Force axes for --members: 0=local, 1=global (per OpenSTAADPy docs)",
    )
    parser.add_argument("--json", type=Path, default=None, help="Write summary JSON here")
    args: argparse.Namespace = parser.parse_args(argv)

    original: Path = args.std.resolve()
    if not original.is_file():
        print(f"File not found: {original}", file=sys.stderr)
        return 2

    work_dir: Path = args.work_dir.resolve()
    work_dir.mkdir(parents=True, exist_ok=True)
    work_std: Path = work_dir / original.name
    for stale in work_dir.glob(original.stem + ".*"):
        if stale.suffix.lower() != ".std":
            try:
                stale.unlink()
            except OSError:
                pass
    shutil.copy2(original, work_std)

    staad: Any = run_analysis(work_std, args.timeout)
    try:
        summary: RunSummary = summarise(original, work_std, staad, args.members, args.local)
    finally:
        staad.CloseSTAADFile()

    payload: str = json.dumps(asdict(summary), indent=2)
    if args.json is not None:
        args.json.write_text(payload, encoding="utf-8")
    print(payload)
    return 0 if summary.n_errors == 0 else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
