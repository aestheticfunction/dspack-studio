# Negative controls for IS-RL-7, IS-RL-8 and IS-RL-6 (INSPECTOR-SAFETY.md section 35): each one change to the head's source.
# controls-x.py list | controls-x.py <name> (applies it to the working tree; controls-x-build.sh restores from git).
import sys
D = "apps/composer/experimental/workspace/"
L, P, V, C = D + "library.tsx", D + "playground.tsx", D + "version-menu.tsx", D + "confirm-place.ts"
CONTROLS = {
    "x1-restore-control-not-at-the-end": (L, 'className="cl-tool cl-withdraw" onClick={() => setOpen("restore")}', 'className="cl-tool" onClick={() => setOpen("restore")}'),
    "x2-restore-buttons-in-a-row": (L, '<div className="cl-withdraw__confirm" ref={row}>\n          <button className="cl-tool cl-tool--primary"', '<div className="cl-bar__actions" ref={row}>\n          <button className="cl-tool cl-tool--primary"'),
    "p1-playground-buttons-in-a-row": (P, '<div className="pg-halves" data-testid="pg-withdraw-confirm">', '<div className="pg-cactions" data-testid="pg-withdraw-confirm">'),
    "p2-playground-control-full-width": (P, '<div className="pg-halves">\n                <button', '<div>\n                <button'),
    "m1-menu-does-not-say-where": (V, "a.run(pressed);", "a.run(null);"),
    "m2-canvas-does-not-say-where": (L, "openRestore(pressedBox(e))", "openRestore(null)"),
    "m3-ends-never-changed": (C, "  set(true);\n  if (beside(at(), pressed)) return;\n", ""),
    "m4-no-space-added": (C, "of spaces(at(), pressed)) {", "of spaces(at(), pressed).slice(0, 0)) {"),
    "m5-placed-once": (C, "const SETTLES = 6;", "const SETTLES = 0;"),
}
if sys.argv[1] == "list":
    print("\n".join(CONTROLS))
else:
    f, a, b = CONTROLS[sys.argv[1]]
    s = open(f, encoding="utf-8").read()
    if s.count(a) != 1:
        sys.exit(f"{sys.argv[1]}: expected one occurrence, found {s.count(a)}")
    open(f, "w", encoding="utf-8").write(s.replace(a, b))
