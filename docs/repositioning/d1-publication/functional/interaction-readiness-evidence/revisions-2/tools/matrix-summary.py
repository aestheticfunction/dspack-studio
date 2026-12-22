# Second targeted revisions (TR3-AC7): the interaction matrix at several builds side by side, from the observations of
# zz-ir-matrix.spec.ts, each row's outcome as matrix-compare.py judges it. Prints the count of rows per build and
# outcome; then every row whose outcome or after-state differs between builds, or is not as meant at some build, with
# the outcome at each. Usage: matrix-summary.py <label>=<a.jsonl> <label>=<b.jsonl> ...
import importlib.util, os, sys
from collections import Counter
spec = importlib.util.spec_from_file_location("mc", os.path.join(os.path.dirname(os.path.abspath(__file__)), "matrix-compare.py"))
src = open(spec.origin).read().split("\na = load(")[0]
mc = {}
exec(compile(src, spec.origin, "exec"), mc)
builds = [(a.split("=", 1)[0], mc["load"](a.split("=", 1)[1])) for a in sys.argv[1:]]
keys = sorted(set().union(*[set(d) for _, d in builds]))
print("rows per build: " + ", ".join(f"{label} {len(d)}" for label, d in builds))
for label, d in builds:
    c = Counter(mc["outcome"](r)[0] for r in d.values())
    u = sum(1 for r in d.values() if "UNDER" in mc["after"](r))
    print(f"{label}: " + ", ".join(f"{k} {v}" for k, v in sorted(c.items())) + f"; control or guidance under the bar after the input: {u}")
print()
print("size | target | placement | input | " + " | ".join(label for label, _ in builds))
for k in keys:
    cells = []
    for _, d in builds:
        r = d.get(k)
        cells.append("n/a" if r is None else mc["outcome"](r)[0] + ("" if "UNDER" not in mc["after"](r) else " (" + mc["after"](r) + ")"))
    if len(set(cells)) > 1 or any(c != "as meant" for c in cells):
        print(" | ".join(k) + " | " + " | ".join(cells))
