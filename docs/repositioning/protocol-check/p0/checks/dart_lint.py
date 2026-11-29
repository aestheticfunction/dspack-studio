"""Check 5: the Dart a2ui CLI's lint (dart/a2ui_cli at the pinned commit), with --fatal-warnings.

It checks freestanding catalog files: structure, catalogId, protocolVersion, metadata, $ref targets, reserved
@-prefixed function names, and from 1.0 the UAX 31 identifier rule on components, functions and properties. It does
not read messages, so it judges the catalogs only.

    python -I dart_lint.py WORK
"""
import copy, json, os, subprocess, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import Results, catalogs, first_line  # noqa: E402

work = sys.argv[1]
dart = os.path.join(work, "dartsdk", "dart-sdk", "bin", "dart")
cli = os.path.join(work, "dartcli", "a2ui_cli")
r = Results("dart-a2ui-lint", work)


def lint(doc, name):
    path = os.path.join(work, f"lint-{name}.json")
    with open(path, "w") as f:
        json.dump(doc, f)
    p = subprocess.run([dart, "run", "bin/a2ui.dart", "lint", "--fatal-warnings", "--catalog", path], cwd=cli, capture_output=True, text=True, timeout=600)
    return p.returncode == 0, (p.stdout + p.stderr).strip()


def findings(output):
    lines = [first_line(x) for x in output.splitlines() if x.strip()]
    return f"{len(lines)} line(s): " + " | ".join(lines[:8]) if lines else "no output"


basic = json.load(open(os.path.join(work, "a2ui", "catalogs", "basic", "v1", "catalog.json")))
ok, out = lint(basic, "control-basic-v1")
r.control("upstream basic v1 catalog", True, ok, findings(out))
broken = copy.deepcopy(basic)
broken["components"]["Bad Name"] = copy.deepcopy(next(iter(basic["components"].values())))
ok, out = lint(broken, "control-basic-v1-broken")
r.control("the same catalog with one component renamed to a non-identifier ('Bad Name')", False, ok, findings(out))

for (ref, v), doc in sorted(catalogs(work).items()):
    ok, out = lint(doc, f"{ref}-{v}")
    r.add(f"catalog {ref} {v}", "no errors or warnings", "pass" if ok else "fail", findings(out))

# Diagnostic only: a catalog without protocolVersion is read as 0.9, so the 1.0 rules never run on today's "1.0"
# catalogs. Declaring it shows what the 1.0 rules would say (P1 must write protocolVersion).
for (ref, v), doc in sorted(catalogs(work).items()):
    if v != "1.0":
        continue
    ok, out = lint({**doc, "protocolVersion": "1.0"}, f"{ref}-{v}-declared")
    r.add(f"diagnostic catalog {ref} {v} with protocolVersion 1.0 declared", "diagnostic only", "pass" if ok else "fail", findings(out))

r.write(work)
