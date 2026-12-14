"""Hand checks of the aluminium tubes and stainless wires from STAAD member forces.

Reads work/forces.json (from extract_forces.py) and writes work/results.json,
which report.typ turns into the PDF.

Method (follows the previous engineer's report and Kiessling et al.,
"Contact Lines for Electrical Railways", 3rd ed., Cl. 13.4.2 / 13.8.4):

  Tubes, tension      : N/N_Rd + M/M_Rd <= 1                       (Eq. 13.26)
  Tubes, compression  : N/(chi A fy/gM) + k M/M_Rd <= 1            (Eq. 13.30-13.35)
  Tubes, shear        : V / V_Rd <= 1,  V_Rd = Av fy / (sqrt(3) gM), Av = 2A/pi
  Wires, tension      : N / N_Rd <= 1,  N_Rd = A fu / gM_rope
  Steel mast (1-3)    : taken from STAAD's EN 1993-1-1 check (not hand-checked)

Sign convention of the extracted data: axial positive = compression.
"""

from __future__ import annotations

import json
import math
import sys
from dataclasses import asdict, dataclass, field
from pathlib import Path

RUNS_DIR: Path = Path(__file__).resolve().parents[2] / "090-runs" / "drop-tube"
from typing import Any

# --------------------------------------------------------------------------- #
# Inputs / assumptions (all stated in the PDF)
# --------------------------------------------------------------------------- #

ULS_CASES: list[int] = [7, 8, 9, 14]  # factored combinations (strength)
SLS_CASES: list[int] = [10, 11, 12, 13, 15]  # unfactored combinations (deflection)
TUBE_MEMBERS: list[int] = [4, 5, 6, 7, 8, 10, 12]
WIRE_MEMBERS: list[int] = [9, 11]
MAST_MEMBERS: list[int] = [1, 2, 3]

# Aluminium tubes, AlMgSi1 F31 / EN AW-6082 T6 (report Table 1, Kiessling Table 13.5).
# key -> (outer dia mm, wall mm, f0.2 N/mm2, Wpl as printed in report, Vrd as printed, Mrd as printed)
# The report uses f0.2 = 250 for the 4 mm wall and 260 for the 6 mm wall.
TUBE_SPECS: dict[str, tuple[float, float, float, float, float, float]] = {
    "55x6": (55.0, 6.0, 260.0, 14778.0, 127.0, 3.49),
    "42x4": (42.0, 4.0, 250.0, 5798.0, 62.6, 1.31),
}
# Which section each tube member carries (v6: registration arm 8 and steady arm 10 are 42x4).
TUBE_SECTION_OF: dict[int, str] = {4: "55x6", 5: "55x6", 6: "55x6", 7: "55x6", 8: "42x4", 10: "42x4", 12: "55x6"}
E_AL: float = 70000.0  # N/mm2
GAMMA_M1: float = 1.1  # EN 50119 as used in report / Kiessling
ALPHA_IMP: float = 0.21  # imperfection factor, buckling class A
BETA_M: float = 1.3  # moment factor used in Kiessling Eq. 13.35 for tubes
K_BUCKLE: float = 1.0  # effective length factor (member length used, as Kiessling 13.8.4)
K_MAX: float = 1.5  # upper limit on k (Eq. 13.32)
MU_MAX: float = 0.9  # upper limit on mu (Eq. 13.35)

# Stainless wire, 6 mm solid round. ASSUMED strength: confirm against the wire specification.
WIRE_D: float = 6.0  # mm
WIRE_FU: float = 500.0  # N/mm2  ASSUMED minimum tensile strength (austenitic stainless)
GAMMA_M_ROPE: float = 1.5  # metallic ropes in tension (EN 50119 via Kiessling Cl. 13.4.2.2)

DEFL_LIMIT_RATIO: float = 1.0 / 100.0  # member deflection <= L/100 (report 5.1, Kiessling)
WIRE_ACTIVE_TOL: float = 0.01  # kN: below this a wire is treated as slack (cable keeps a tiny minimum tension)


# --------------------------------------------------------------------------- #
# Section / resistance data
# --------------------------------------------------------------------------- #


@dataclass
class TubeSection:
    """Geometric properties and design resistances of one aluminium tube section."""

    key: str  # "55x6" | "42x4"
    d_out: float  # mm
    t: float  # mm
    d_in: float  # mm
    area: float  # mm2
    inertia: float  # mm4
    radius_gyration: float  # mm
    w_el: float  # mm3
    w_pl: float  # mm3
    w_pl_report: float  # mm3 (as printed in report Table 1 / Kiessling Table 13.5)
    fy: float  # N/mm2
    e: float  # N/mm2
    gamma_m: float
    n_rd: float  # kN  A fy / gM
    m_rd: float  # kN.m Wpl fy / gM
    av: float  # mm2 shear area 2A/pi
    v_rd: float  # kN
    v_rd_report: float  # kN as printed in report Table 2 (uses Av = A)
    m_rd_report: float  # kN.m as printed in report Table 2
    lambda_1: float  # pi sqrt(E/fy)


def make_tube_section(key: str) -> TubeSection:
    d_out, t, fy, w_pl_rep, v_rd_rep, m_rd_rep = TUBE_SPECS[key]
    d_in: float = d_out - 2.0 * t
    area: float = math.pi / 4.0 * (d_out**2 - d_in**2)
    inertia: float = math.pi / 64.0 * (d_out**4 - d_in**4)
    i_rad: float = math.sqrt(inertia / area)
    w_el: float = inertia / (d_out / 2.0)
    w_pl: float = (d_out**3 - d_in**3) / 6.0
    av: float = 2.0 * area / math.pi
    return TubeSection(
        key=key,
        d_out=d_out,
        t=t,
        d_in=d_in,
        area=area,
        inertia=inertia,
        radius_gyration=i_rad,
        w_el=w_el,
        w_pl=w_pl,
        w_pl_report=w_pl_rep,
        fy=fy,
        e=E_AL,
        gamma_m=GAMMA_M1,
        n_rd=area * fy / GAMMA_M1 / 1000.0,
        m_rd=w_pl * fy / GAMMA_M1 / 1e6,
        av=av,
        v_rd=av * fy / math.sqrt(3.0) / GAMMA_M1 / 1000.0,
        v_rd_report=v_rd_rep,
        m_rd_report=m_rd_rep,
        lambda_1=math.pi * math.sqrt(E_AL / fy),
    )


@dataclass
class WireSection:
    d: float
    area: float
    fu: float
    gamma_m: float
    n_rd: float  # kN


def make_wire_section() -> WireSection:
    area: float = math.pi / 4.0 * WIRE_D**2
    return WireSection(
        d=WIRE_D, area=area, fu=WIRE_FU, gamma_m=GAMMA_M_ROPE,
        n_rd=area * WIRE_FU / GAMMA_M_ROPE / 1000.0,
    )


# --------------------------------------------------------------------------- #
# Tube check at one station
# --------------------------------------------------------------------------- #


@dataclass
class TubeCheck:
    """Full working of the tube interaction check at one load case and station."""

    load_case: int
    distance: float  # m
    n_ed: float  # kN (+ compression)
    m_ed: float  # kN.m resultant of My, Mz
    v_ed: float  # kN resultant of Vy, Vz
    regime: str  # "tension" | "compression" | "none"
    # compression terms (None for tension)
    length_cr: float | None = None  # m
    slenderness: float | None = None
    slenderness_rel: float | None = None
    phi: float | None = None
    chi: float | None = None
    n_b_rd: float | None = None  # kN
    mu: float | None = None
    k: float | None = None
    axial_ratio: float = 0.0
    moment_ratio: float = 0.0
    interaction: float = 0.0
    shear_ratio: float = 0.0


def check_tube_station(
    sec: TubeSection, length: float, lc: int, dist: float,
    axial: float, my: float, mz: float, vy: float, vz: float,
) -> TubeCheck:
    """Evaluate Eq. 13.26 (tension) or Eq. 13.30 (compression) at one station."""
    m_ed: float = math.hypot(my, mz)
    v_ed: float = math.hypot(vy, vz)
    shear_ratio: float = v_ed / sec.v_rd
    chk: TubeCheck = TubeCheck(
        load_case=lc, distance=dist, n_ed=axial, m_ed=m_ed, v_ed=v_ed,
        regime="none", shear_ratio=shear_ratio,
    )
    moment_ratio: float = m_ed / sec.m_rd
    if axial <= 0.0:
        chk.regime = "tension" if axial < 0.0 else "none"
        chk.axial_ratio = abs(axial) / sec.n_rd
        chk.moment_ratio = moment_ratio
        chk.interaction = chk.axial_ratio + moment_ratio
        return chk

    l_cr: float = K_BUCKLE * length  # m
    lam: float = (l_cr * 1000.0) / sec.radius_gyration
    lam_rel: float = lam / sec.lambda_1
    phi: float = 0.5 * (1.0 + ALPHA_IMP * (lam_rel - 0.2) + lam_rel**2)
    chi: float = min(1.0, 1.0 / (phi + math.sqrt(max(phi**2 - lam_rel**2, 0.0))))
    n_b_rd: float = chi * sec.n_rd
    mu: float = min(chi * (2.0 * BETA_M - 4.0) + (sec.w_pl / sec.w_el - 1.0), MU_MAX)
    k: float = min(1.0 - mu * (axial * 1000.0) / (chi * sec.area * sec.fy), K_MAX)
    chk.regime = "compression"
    chk.length_cr, chk.slenderness, chk.slenderness_rel = l_cr, lam, lam_rel
    chk.phi, chk.chi, chk.n_b_rd, chk.mu, chk.k = phi, chi, n_b_rd, mu, k
    chk.axial_ratio = axial / n_b_rd
    chk.moment_ratio = k * moment_ratio
    chk.interaction = chk.axial_ratio + chk.moment_ratio
    return chk


# --------------------------------------------------------------------------- #
# Result containers for the PDF
# --------------------------------------------------------------------------- #


@dataclass
class LcSummary:
    """Peak actions and utilisation of one member in one load case."""

    load_case: int
    title: str
    n_comp_max: float  # kN, largest compression (>=0)
    n_tens_max: float  # kN, largest tension (>=0)
    m_max: float  # kN.m
    v_max: float  # kN
    interaction: float
    shear_ratio: float
    wire_active: bool | None = None  # wires only


@dataclass
class MemberResult:
    member: int
    start_node: int
    end_node: int
    length: float
    section: str
    material: str
    method: str  # "STAAD EN 1993-1-1" | "Hand check"
    hand_checked: bool
    utilisation: float
    status: str
    governing_lc: int | None
    governing_title: str
    governing_clause: str
    tube_key: str = ""  # tubes only: key into the 'tubes' section table
    note: str = ""
    lc_table: list[LcSummary] = field(default_factory=list)
    governing_check: TubeCheck | None = None
    deflection_max: float | None = None  # m
    deflection_limit: float | None = None  # m
    deflection_lc: int | None = None
    deflection_ratio: float | None = None


def peak_actions(stations: list[dict[str, Any]]) -> tuple[float, float, float, float]:
    """Largest compression, largest tension, largest resultant moment and shear."""
    n_c: float = max((s["axial"] for s in stations), default=0.0)
    n_t: float = max((-s["axial"] for s in stations), default=0.0)
    m: float = max((math.hypot(s["moment_y"], s["moment_z"]) for s in stations), default=0.0)
    v: float = max((math.hypot(s["shear_y"], s["shear_z"]) for s in stations), default=0.0)
    return max(n_c, 0.0), max(n_t, 0.0), m, v


def main(argv: list[str]) -> int:
    in_path: Path = Path(argv[0]) if argv else RUNS_DIR / "forces.json"
    out_path: Path = (
        Path(argv[1]) if len(argv) > 1 else RUNS_DIR / "results.json"
    )
    data: dict[str, Any] = json.loads(in_path.read_text(encoding="utf-8"))
    titles: dict[int, str] = {int(k): v for k, v in data["load_cases"].items()}
    members: dict[int, dict[str, Any]] = {m["member"]: m for m in data["members"]}
    tubes: dict[str, TubeSection] = {k: make_tube_section(k) for k in TUBE_SPECS}
    tube: TubeSection = tubes["55x6"]
    wire: WireSection = make_wire_section()
    staad_checks: dict[int, dict[str, Any]] = {
        c["member"]: c for c in data["staad_code_checks"]
    }

    results: list[MemberResult] = []

    for mid in sorted(members):
        md: dict[str, Any] = members[mid]
        length: float = md["length"]
        base: MemberResult
        if mid in MAST_MEMBERS:
            c: dict[str, Any] | None = staad_checks.get(mid)
            base = MemberResult(
                member=mid, start_node=md["start_node"], end_node=md["end_node"], length=length,
                section="SHS 150x6.3", material="Steel",
                method="STAAD EN 1993-1-1", hand_checked=False,
                utilisation=float(c["ratio"]) if c else float("nan"),
                status=str(c["status"]) if c else "n/a",
                governing_lc=int(c["load_case"]) if c else None,
                governing_title=titles.get(int(c["load_case"]), "") if c else "",
                governing_clause=str(c["clause"]) if c else "",
                note="Checked by STAAD EN 1993-1-1:2005 (not hand-checked).",
            )
            for lc in ULS_CASES:
                n_c, n_t, m_pk, v_pk = peak_actions(md["stations"][str(lc)])
                base.lc_table.append(LcSummary(lc, titles[lc], n_c, n_t, m_pk, v_pk, 0.0, 0.0))
            results.append(base)
            continue

        if mid in TUBE_MEMBERS:
            tkey: str = TUBE_SECTION_OF[mid]
            tsec: TubeSection = tubes[tkey]
            base = MemberResult(
                member=mid, start_node=md["start_node"], end_node=md["end_node"], length=length,
                section=(f"Aluminium tube OD {tsec.d_out:.0f} / ID {tsec.d_out - 2 * tsec.t:.0f} mm "
                         f"(t = {tsec.t:.0f} mm)"), material="AlMgSi1 F31",
                method="Hand check", hand_checked=True,
                utilisation=0.0, status="", governing_lc=None, governing_title="",
                governing_clause="Kiessling Eq. 13.26 / 13.30", tube_key=tkey,
            )
            worst: TubeCheck | None = None
            for lc in ULS_CASES:
                sts: list[dict[str, Any]] = md["stations"][str(lc)]
                lc_worst: TubeCheck | None = None
                for s in sts:
                    ck: TubeCheck = check_tube_station(
                        tsec, length, lc, s["distance"], s["axial"],
                        s["moment_y"], s["moment_z"], s["shear_y"], s["shear_z"],
                    )
                    if lc_worst is None or ck.interaction > lc_worst.interaction:
                        lc_worst = ck
                    if worst is None or ck.interaction > worst.interaction:
                        worst = ck
                n_c, n_t, m_pk, v_pk = peak_actions(sts)
                assert lc_worst is not None
                base.lc_table.append(
                    LcSummary(lc, titles[lc], n_c, n_t, m_pk, v_pk,
                              lc_worst.interaction, max(s_.shear_ratio for s_ in [lc_worst]))
                )
            assert worst is not None
            base.governing_check = worst
            base.utilisation = worst.interaction
            base.status = "PASS" if worst.interaction <= 1.0 else "FAIL"
            base.governing_lc = worst.load_case
            base.governing_title = titles[worst.load_case]
            # Deflection (SLS), supplementary
            lim: float = length * DEFL_LIMIT_RATIO
            dmax: float = 0.0
            dlc: int = SLS_CASES[0]
            for lc in SLS_CASES:
                for s in md["stations"][str(lc)]:
                    if s["defl_y"] is None or s["defl_z"] is None:
                        continue
                    dd: float = math.hypot(s["defl_y"], s["defl_z"])
                    if dd > dmax:
                        dmax, dlc = dd, lc
            base.deflection_max, base.deflection_limit = dmax, lim
            base.deflection_lc, base.deflection_ratio = dlc, dmax / lim
            results.append(base)
            continue

        if mid in WIRE_MEMBERS:
            base = MemberResult(
                member=mid, start_node=md["start_node"], end_node=md["end_node"], length=length,
                section="WIRE (MODELLED AS TENSION-ONLY ROD), 6 mm dia stainless", material="Stainless steel (strength ASSUMED)",
                method="Hand check", hand_checked=True,
                utilisation=0.0, status="", governing_lc=None, governing_title="",
                governing_clause="N / N_Rd, gamma_M = 1.5 (metallic rope)",
            )
            peak_t: float = 0.0
            peak_lc: int = ULS_CASES[0]
            for lc in ULS_CASES:
                sts = md["stations"][str(lc)]
                n_c, n_t, m_pk, v_pk = peak_actions(sts)
                active: bool = n_t > WIRE_ACTIVE_TOL
                base.lc_table.append(
                    LcSummary(lc, titles[lc], n_c, n_t, m_pk, v_pk,
                              n_t / wire.n_rd, 0.0, wire_active=active)
                )
                if n_t > peak_t:
                    peak_t, peak_lc = n_t, lc
            base.utilisation = peak_t / wire.n_rd
            base.status = "PASS" if base.utilisation <= 1.0 else "FAIL"
            base.governing_lc = peak_lc
            base.governing_title = titles[peak_lc]
            n_slack: int = sum(1 for r in base.lc_table if r.wire_active is False)
            if n_slack:
                base.note = (
                    f"SLACK: switched off by the tension-only analysis in {n_slack} of "
                    f"{len(ULS_CASES)} ULS cases."
                )
            results.append(base)

    payload: dict[str, Any] = {
        "std_file": data["std_file"],
        "converted_from": data.get("converted_from"),
        "analysis": data["analysis"],
        "uls_cases": ULS_CASES,
        "sls_cases": SLS_CASES,
        "load_titles": {str(k): v for k, v in titles.items()},
        "tube": asdict(tube),
        "tubes": {k: asdict(v) for k, v in tubes.items()},
        "wire": asdict(wire),
        "params": {
            "alpha": ALPHA_IMP, "beta_m": BETA_M, "k_buckle": K_BUCKLE,
            "mu_max": MU_MAX, "k_max": K_MAX, "defl_ratio": DEFL_LIMIT_RATIO,
            "wire_fu_assumed": WIRE_FU,
        },
        "members": [asdict(r) for r in results],
    }
    out_path.write_text(json.dumps(payload, indent=1), encoding="utf-8")

    print(f"{'Mem':>3} {'Method':<18} {'Util':>6} {'Status':<5} {'LC':>3}  Note")
    for r in results:
        print(f"{r.member:>3} {r.method:<18} {r.utilisation:6.3f} {r.status:<5} "
              f"{str(r.governing_lc):>3}  {r.note}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
