"""Reference implementation of the radial force at a contact-wire support: exact (sine) form and the Kiessling shortcut.

The playground and the line model use the SHORTCUT (Kiessling Eq. 4.12/4.15, cited in the book). This file keeps the EXACT
form for reference and for spot checks. Derivation and error analysis: span-length-note.typ / .pdf.

Inputs per span k (k = i: the span before support i, k = i+1: the span after it):
    l  arc length along the track axis, m (= chainage difference on the layout plan)
    h  versine of the span, m, signed: + when the track curves towards the support's side (pole inside the curve), - away
Stagger b is signed, m. H is the wire tension, N. s_i = +1 / -1 for a support on the left / right of the track.
Positive result = push-off (towards the support).

    python radial_exact.py        # runs Example 4.2 and the Klang span as checks
"""
from math import asin, atan, copysign, sin


def theta_from_versine(l, h, iterations=6):
    """Angle theta = l/R (rad, signed like h) from arc l and versine h by solving h = (l/theta)(1 - cos(theta/2)).
    Iteration theta <- (8h/l) / (1 - theta^2/48); converges in 2-3 steps for any realistic railway curve."""
    t = 8.0 * h / l
    for _ in range(iterations):
        t = (8.0 * h / l) / (1.0 - t * t / 48.0)
    return t


def chord(l, theta):
    """Straight wire length for an arc l turning through theta."""
    return l if theta == 0 else 2.0 * (l / abs(theta)) * sin(abs(theta) / 2.0)


def span_force_exact(H, l, h, db):
    """Sideways force H*sin(theta/2 + alpha) from one span; db = b_i - b_other (signed stagger change over the span)."""
    th = theta_from_versine(l, h)
    alpha = atan(db / chord(l, th))
    return H * sin(th / 2.0 + alpha)


def F_exact(H, side, l_i, h_i, l_p, h_p, b_m, b_i, b_p):
    """Exact F_Ri for support i (sine form, exact R from the versines)."""
    return side * (span_force_exact(H, l_i, h_i, b_i - b_m) + span_force_exact(H, l_p, h_p, b_i - b_p))


def F_shortcut(H, side, l_i, h_i, l_p, h_p, b_m, b_i, b_p):
    """Kiessling shortcut, versine form: H[(b_i-b_m)/l_i + (b_i-b_p)/l_p] + 4H[h_i/l_i + h_p/l_p]  (h_f = l^2/8R, R = l^2/8h)."""
    return side * H * ((b_i - b_m) / l_i + (b_i - b_p) / l_p + 4.0 * (h_i / l_i + h_p / l_p))


if __name__ == "__main__":
    # Kiessling Example 4.2: H = 10 kN, R = 2000 m (curve towards the pole), b = -0.3, 0.1, -0.3 m, l = 64, 53 m
    H, R = 10_000.0, 2000.0
    li, lp = 64.0, 53.0
    hi, hp = li * li / (8 * R), lp * lp / (8 * R)          # versines for R = 2000 m via the shortcut, so the exact R is 0.012 % lower: 430.446 N here vs 430.441 N in the note (R = 2000 used directly)
    args = (H, +1, li, hi, lp, hp, -0.3, 0.1, -0.3)
    print(f"Example 4.2: book 430.5 N | shortcut {F_shortcut(*args):.3f} N | exact {F_exact(*args):.3f} N")
    # Klang span: l = 31 m (arc), h = 294 mm
    th = theta_from_versine(31.0, 0.294)
    print(f"Klang span: theta = {th:.7f} rad, R = {31.0 / th:.2f} m, chord = {chord(31.0, th):.4f} m, "
          f"curvature term {10_000 * sin(th / 2):.2f} N (exact) vs {4 * 10_000 * 0.294 / 31:.2f} N (shortcut)")
