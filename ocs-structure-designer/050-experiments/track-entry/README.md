# Track geometry entry: five prototypes

Open any `track-entry-N-*.html` in a browser (no server, no libraries). Each page starts with an empty dataset:
the left panel is the data entry, the right side is a live 3D / plan view that spawns the track and masts as you type.
`python build.py` regenerates the five pages from `src/`.

| # | File | Entry mechanism |
|---|---|---|
| 1 | `track-entry-1-console.html` | Type chainages and commands (`34.063`, `+55 x6`, `curve 393 L all`); ghost preview while typing; command log. |
| 2 | `track-entry-2-ruler.html` | Set the stretch (from/to), then click along a vertical chainage ruler to drop masts, drag handles to move. |
| 3 | `track-entry-3-hotbar.html` | Game-style hotbar of span presets: keys 1-6 place the next mast, `R` repeats, `Backspace` undoes, ghost shows the next mast. |
| 3.1 | `track-entry-3.1-hotbar.html` | Refined 3: compact next-mast row with a typeable/scrubbable span, no preset hotbar, orbit can no longer go under the ground (same drag-orbit feel as the radial-force toy). |
| 4 | `track-entry-4-zones.html` | Describe zones (from, to, span, stagger zigzag, curve); masts are generated. |
| 5 | `track-entry-5-viewport.html` | Tools (Select V / Place P / Delete X): click the track in the view; outliner with editable chainages. |

**Minimal input.** Only the chainage of each mast is required. Spans are derived. Mast side, stagger, and the curve (versine mm + left/right) of the span after a mast are optional
and live in a collapsed "Refine selected mast" panel (all except 4, where they are zone rules).

**Viewport (shared, `src/tk.js`).** Drag = orbit, right-drag or Shift-drag = pan, wheel = zoom, double-click = frame all. Bottom-right view cube: click a face for
Top / Front / Right / Back / Left / Bottom (Top switches to orthographic), drag the cube to orbit. Home frames the line; `3D` toggles perspective / orthographic; the third button toggles labels.
Curves are drawn as one circular arc per span (chainage = arc length, versine h gives R = l^2 / 8h). Stagger is drawn x4 so it is visible.
Ctrl+Z / Ctrl+Y undo and redo in every prototype.

**Test hooks** (URL hash): `#sample` loads a sample line, `#noanim` disables camera tweens, `#view=top` opens the plan view.
Prototype specific: 1 `#cmd=30.000;+28 x9`, 2 and 5 `#range`, 3 `#seq`.

Not built yet: connecting this to the radial-force check, per-line spans for shared masts, saving / loading.
