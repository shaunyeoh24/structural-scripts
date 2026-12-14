"""Scratch numerical check of the radial-force formulas (Kiessling 4.6, 4.9, 4.12) and the versine form.

Run: ..\\..\\040-code-helpers\\staad_runner\\.venv\\Scripts\\python.exe radial_check.py
Writes radial-data.typ for radial-force.typ.
"""
from __future__ import annotations

import json
import math
from pathlib import Path


def stagger_term(H: float, b: tuple[float, float, float], l: tuple[float, float]) -> float:
    """H[(b_i-b_{i-1})/l_i + (b_i-b_{i+1})/l_{i+1}]  (Kiessling 4.6 / first bracket of 4.12), N."""
    bm, bi, bp = b
    return H * ((bi - bm) / l[0] + (bi - bp) / l[1])


def curvature_term_R(H: float, l: tuple[float, float], R: float) -> float:
    """H (l_i + l_{i+1}) / (2 R)  (Kiessling 4.10); R = +inf gives 0. R positive = support on the inside."""
    return 0.0 if math.isinf(R) else H * (l[0] + l[1]) / (2.0 * R)


def versine(l: float, R: float) -> float:
    """Mid-ordinate of a chord l on radius R (small-angle form), m. f = l^2 / (8 R)."""
    return 0.0 if math.isinf(R) else l * l / (8.0 * R)


def versine_exact(l: float, R: float) -> float:
    """Exact sagitta f = R - sqrt(R^2 - l^2/4)."""
    return 0.0 if math.isinf(R) else R - math.sqrt(R * R - l * l / 4.0)


def radius_from_versine(l: float, f: float) -> float:
    """R = l^2/(8 f); exact: R = l^2/(8 f) + f/2.  f = 0 means tangent (R = inf)."""
    return math.inf if f == 0.0 else l * l / (8.0 * f)


def curvature_term_f(H: float, l: tuple[float, float], f: tuple[float, float]) -> float:
    """4 H (f_i / l_i + f_{i+1} / l_{i+1}); no division by R."""
    return 4.0 * H * (f[0] / l[0] + f[1] / l[1])


def exact_49(H: float, b: tuple[float, float, float], l: tuple[float, float], R: float) -> float:
    """Kiessling 4.8 + cosine law (the exact geometry behind 4.9), N."""
    bm, bi, bp = b
    c1 = ((R + bi) ** 2 + l[0] ** 2 - (R + bm) ** 2) / (2.0 * (R + bi) * l[0])
    c2 = ((R + bi) ** 2 + l[1] ** 2 - (R + bp) ** 2) / (2.0 * (R + bi) * l[1])
    return H * (c1 + c2)


def main() -> None:
    out: dict[str, object] = {}

    # --- Kiessling worked examples -------------------------------------------------
    H1 = 10000.0
    b1 = (-0.3, 0.1, -0.3)
    l1 = (64.0, 53.0)
    out["ex41"] = {"H": H1, "b": b1, "l": l1, "F": stagger_term(H1, b1, l1), "book": 138.0}

    R2 = 2000.0
    f2 = (versine(64.0, R2), versine(53.0, R2))
    out["ex42"] = {
        "H": H1, "b": b1, "l": l1, "R": R2, "f": f2,
        "stag": stagger_term(H1, b1, l1),
        "curv_R": curvature_term_R(H1, l1, R2),
        "curv_f": curvature_term_f(H1, l1, f2),
        "F_412": stagger_term(H1, b1, l1) + curvature_term_R(H1, l1, R2),
        "F_vers": stagger_term(H1, b1, l1) + curvature_term_f(H1, l1, f2),
        "F_49": exact_49(H1, b1, l1, R2),
        "book": 430.5,
        # same stagger with the printed-as-positive b_{i-1}=+0.3 reading
        "F_412_alt": stagger_term(H1, (0.3, 0.1, -0.3), l1) + curvature_term_R(H1, l1, R2),
        "F_412_alt_minus": stagger_term(H1, (0.3, 0.1, -0.3), l1) - curvature_term_R(H1, l1, R2),
        "stag_alt": stagger_term(H1, (0.3, 0.1, -0.3), l1),
        "F_49_alt_pos": exact_49(H1, (0.3, 0.1, -0.3), l1, R2),
        "F_49_alt_neg": exact_49(H1, (0.3, 0.1, -0.3), l1, -R2),
    }

    b3 = (0.3, -0.10, -3.50)
    l3 = (56.0, 64.0)
    out["ex43"] = {"H": H1, "b": b3, "l": l3, "F": stagger_term(H1, b3, l3), "book": 460.0}

    # --- The five illustrated cases (Drop Tube numbers) ------------------------------
    H, l, b, f = 11000.0, 30.0, 0.20, 0.32
    R = radius_from_versine(l, f)
    s_stag = stagger_term(H, (-b, b, -b), (l, l))          # +b support in a zig-zag
    s_curv = curvature_term_f(H, (l, l), (f, f))
    out["cases"] = {
        "H": H, "l": l, "b": b, "f": f, "R": R, "R_exact": l * l / (8 * f) + f / 2,
        "stag": s_stag, "curv": s_curv, "curv_R": curvature_term_R(H, (l, l), R),
        "stag_47": 4 * H * b / l,
    }

    # --- R <-> versine <-> span validation -------------------------------------------
    rows = []
    for ll, ff in [(30.0, 0.32), (30.0, 0.0), (20.0, 0.10), (60.0, 0.40), (10.0, 0.0125)]:
        Rr = radius_from_versine(ll, ff)
        rows.append({
            "l": ll, "f": ff, "R": None if math.isinf(Rr) else Rr,
            "R_exact": None if ff == 0 else ll * ll / (8 * ff) + ff / 2,
            "f_back": versine(ll, Rr), "f_exact": versine_exact(ll, Rr),
            "F_each": curvature_term_f(H, (ll, ll), (ff, ff)),
        })
    out["vers_rows"] = rows

    # --- R -> infinity ----------------------------------------------------------------
    lim = []
    for Rr in [300.0, 600.0, 1200.0, 2400.0, 10000.0, 1e6, math.inf]:
        lim.append({"R": None if math.isinf(Rr) else Rr,
                    "f": versine(l, Rr), "F": curvature_term_R(H, (l, l), Rr)})
    out["limit"] = lim

    # --- "Which R?" two different radii -----------------------------------------------
    Ha = 10000.0
    la, Ra = (40.0, 60.0), (400.0, 800.0)
    per_span = Ha / 2.0 * (la[0] / Ra[0] + la[1] / Ra[1])
    arith = curvature_term_R(Ha, la, (Ra[0] + Ra[1]) / 2.0)
    kappa = (la[0] / Ra[0] + la[1] / Ra[1]) / (la[0] + la[1])
    weighted = curvature_term_R(Ha, la, 1.0 / kappa)
    fa = (versine(la[0], Ra[0]), versine(la[1], Ra[1]))
    out["which_R"] = {"l": la, "R": Ra, "per_span": per_span, "arith": arith,
                      "weighted": weighted, "R_w": 1.0 / kappa, "f": fa,
                      "F_f": curvature_term_f(Ha, la, fa)}

    # --- S-curve: the curve reverses at support i (signed R: + support inside, - support outside) ----
    sc_rows = []
    for ll, RR in [((40.0, 40.0), (600.0, -600.0)), ((40.0, 50.0), (500.0, -800.0))]:
        hh = (versine(ll[0], RR[0]), versine(ll[1], RR[1]))
        mean_R = (RR[0] + RR[1]) / 2.0
        sc_rows.append({
            "l": ll, "R": RR, "h": hh,
            "per_span": Ha / 2.0 * (ll[0] / RR[0] + ll[1] / RR[1]),
            "per_span_h": curvature_term_f(Ha, ll, hh),
            "mean_R": mean_R,
            "single_mean": None if mean_R == 0.0 else curvature_term_R(Ha, ll, mean_R),
        })
    out["s_curve"] = sc_rows

    Path("radial-data.json").write_text(json.dumps(out, indent=1))
    for k, v in out.items():
        print(k, json.dumps(v)[:400])


if __name__ == "__main__":
    main()
