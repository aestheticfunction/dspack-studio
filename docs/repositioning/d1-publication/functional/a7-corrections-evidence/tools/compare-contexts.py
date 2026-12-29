"""Compares the page snapshot CI saved for the failed test with that of each failure reproduced locally on unchanged builds, line by line.

usage: python3 -I compare-contexts.py CI_CONTEXT LOCAL_CONTEXT...
Lines are compared as they are, but for the snapshot's own element numbers.
"""
import difflib, re, sys

def snapshot(path):
    text = open(path, encoding="utf-8").read()
    for body in re.findall(r"```yaml\n(.*?)```", text, re.S):
        if "Your projects" in body:
            return [re.sub(r" \[ref=[^\]]*\]", "", line).rstrip() for line in body.splitlines()]
    raise SystemExit(f"{path}: no page snapshot")

ci = snapshot(sys.argv[1])
print(f"CI: {len(ci)} lines")
same = 0
for path in sys.argv[2:]:
    local = snapshot(path)
    changed = [l for l in difflib.unified_diff(ci, local, lineterm="", n=0) if not l.startswith(("---", "+++", "@@"))]
    same += not changed
    print(f"{'same     ' if not changed else 'differs  '} {len(local)} lines  {'/'.join(path.split('/')[-4:-1])}")
    for line in changed:
        print("    " + line[:240])
print(f"{same} of {len(sys.argv) - 2} have exactly CI's page")
