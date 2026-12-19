"""L-2 mutation checks. Each mutation weakens the correction in discovery.ts one way; the L-2 unit file is run against
it and the tests that fail are listed. The file is restored after every run (and checked byte-for-byte at the end).
Usage (repository root): python3 mutations.py <scratch dir>"""
import json, pathlib, re, subprocess, sys
from collections import Counter

ROOT = pathlib.Path.cwd()
SRC = ROOT / "apps/composer/experimental/workspace/discovery.ts"
OUT = pathlib.Path(sys.argv[1])
head = SRC.read_bytes()
text = head.decode("utf-8")

CONFIRM = "    if (JSON.stringify(late) === JSON.stringify(record) && JSON.stringify(promotionState(ctx.loaded)) === gate) return { ok: true, definition: c, generation: record.generation };"
SNAP = "    const gate = JSON.stringify(promotionState(ctx.loaded));\n    const e = await eligibilityOf(ctx, c, record);"
AFTER = "  const after = await authorizeReference(ctx, ref);\n  if (!after.ok) return { ok: false, code: after.code, reason: after.reason, ...(after.reasons ? { reasons: after.reasons } : {}) };\n"
SECOND = "    if (evaluation === 2) return"
NEXT = "    record = late;\n"

MUTATIONS = [
    ("M1 resolve does not authorize again after host.show", [(AFTER, "")]),
    ("M2 resolve authorizes again only after looking at the host's answer", [
        (AFTER, ""),
        ("  const components = shown.instance.messages", AFTER + "  const components = shown.instance.messages"),
    ]),
    ("M3 no confirmation: an eligible evaluation answers ok at once", [(CONFIRM, CONFIRM.replace("if (JSON.stringify(late) === JSON.stringify(record) && JSON.stringify(promotionState(ctx.loaded)) === gate)", "if (true)"))]),
    ("M4 the confirmation compares the authority only", [(CONFIRM, CONFIRM.replace(" && JSON.stringify(promotionState(ctx.loaded)) === gate", ""))]),
    ("M5 the confirmation compares the gate only", [(CONFIRM, CONFIRM.replace("JSON.stringify(late) === JSON.stringify(record) && ", ""))]),
    ("M6 the authority is compared by generation, not as the whole record", [(CONFIRM, CONFIRM.replace("JSON.stringify(late) === JSON.stringify(record)", "late.generation === record.generation"))]),
    ("M7 the gate's state is taken after the evaluation, not before it", [(SNAP, "    const e = await eligibilityOf(ctx, c, record);\n    const gate = JSON.stringify(promotionState(ctx.loaded));")]),
    ("M8 any difference refuses at once (no second evaluation)", [(SECOND, "    if (evaluation >= 1) return")]),
    ("M9 the second evaluation uses the first read, not what holds then", [(NEXT, "")]),
    ("M10 a third evaluation is allowed", [(SECOND, "    if (evaluation === 3) return")]),
    ("M11 a refusal is confirmed: an ineligible answer from a changed read becomes ok on the second evaluation", [
        ("    if (!e.eligible) return {", "    if (!e.eligible && evaluation === 2) return {"),
    ]),
]

rows = []
try:
    for name, edits in MUTATIONS:
        t = text
        for old, new in edits:
            assert t.count(old) == 1, (name, old)
            t = t.replace(old, new)
        SRC.write_text(t, encoding="utf-8")
        slug = name.split()[0]
        report = OUT / f"mutation-{slug}.json"
        p = subprocess.run(["npx", "vitest", "run", "experimental/workspace/l2-in-flight.test.ts", "--reporter=json", f"--outputFile={report}"], cwd=ROOT / "apps/composer", capture_output=True, text=True, timeout=1200)
        failed = []
        try:
            d = json.loads(report.read_text())
            for f in d["testResults"]:
                for a in f["assertionResults"]:
                    if a["status"] != "passed":
                        failed.append(a["fullName"])
        except Exception as e:  # the run did not report
            failed.append(f"(no report: exit {p.returncode}: {e})")
        ids = Counter(re.sub(r"^L-2 · \S+ at A2UI \S+ ", "", n).split(" ")[0] for n in failed)
        rows.append((name, len(failed), dict(sorted(ids.items()))))
        print(f"{name}\n    caught: {'yes' if failed else 'NO'} ({len(failed)} of 72 fail) {dict(sorted(ids.items()))}", flush=True)
finally:
    SRC.write_bytes(head)
assert SRC.read_bytes() == head
print("discovery.ts restored byte-for-byte")
