# Experiments

`v5-cable-sweep/` and `v5-cable-sweep-brute/`: nonlinear cable analysis of the wires with a range of preload values. The runs diverged and were not used for design. Each folder has its own README.

`radial-force/`: radial force at a contact-wire support (Kiessling Eq. 4.12, versine form). `radial_check.py` writes `radial-data.json`, which the two Typst notes read (`radial-force.typ` for engineers, `radial-force-learn.typ` as a study guide). `radial-force-toy.html` is a standalone interactive playground; open it in a browser.
