"""Negative controls for the Q2 and RO-2 review: deliberate faults put into a SCRATCH copy of the application's source (never committed).
usage: python3 -I nc-patch.py <worktree> <variant a|b|c|d>"""
import sys, pathlib
wt, variant = pathlib.Path(sys.argv[1]), sys.argv[2]
ws = wt / "apps/composer/experimental/shell/journeys/workspace.tsx"
dp = wt / "apps/composer/experimental/workspace/discovery-panel.tsx"
def sub(path, old, new):
    s = path.read_text()
    assert s.count(old) == 1, (path, old, s.count(old))
    path.write_text(s.replace(old, new))
FOCUS = "    focusSoon(() => outlineHeading.current);\n"
BUTTON = '<button className="cl-tool" onClick={() => void (busy || refresh())} aria-disabled={busy || undefined} data-testid="discovery-refresh">'
WORDS = '{busy ? "Checking…" : "Ask again"}'
if variant == "a":
    # Q2: the outline's heading is never given the focus. RO-2 (1): the button never says Checking (it is still made unavailable).
    sub(ws, FOCUS, "")
    sub(dp, WORDS, '{busy ? "Ask again" : "Ask again"}')
elif variant == "b":
    # Q2: the heading is given the focus once, 1.2 s late, whatever has happened since. RO-2 (2): it says Checking but is never made unavailable.
    sub(ws, FOCUS, "    setTimeout(() => outlineHeading.current?.focus(), 1200);\n")
    sub(dp, BUTTON, BUTTON.replace("aria-disabled={busy || undefined}", "aria-disabled={undefined}"))
elif variant == "c":
    # Q2: the focus is given as now, and AGAIN 1.5 s later whatever has happened since. RO-2 (3): after a press, it becomes unavailable and never returns.
    sub(ws, FOCUS, FOCUS + "    setTimeout(() => outlineHeading.current?.focus(), 1500);\n")
    sub(dp, "  const refresh = async () => {", "  const refresh = async (pressed = false) => {")
    sub(dp, "    setBusy(false);\n  };", "    if (!pressed) setBusy(false);\n  };")
    sub(dp, BUTTON, BUTTON.replace("refresh())", "refresh(true))"))
elif variant == "d":
    # RO-2 (4): a press takes the focus from the button (the words and the unavailable state are as now).
    sub(dp, BUTTON, BUTTON.replace("void (busy || refresh())", "void ((document.activeElement as HTMLElement | null)?.blur(), busy || refresh())"))
else:
    raise SystemExit("variant?")
