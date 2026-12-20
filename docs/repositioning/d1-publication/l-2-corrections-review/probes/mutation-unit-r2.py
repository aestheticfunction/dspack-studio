#!/usr/bin/env python3
"""L-2 targeted review (second round): the first review's mutation-unit.py with three mutants added (V-19, V-21, V-22),
run against the REVISED unit file (84 tests at d702f80). The first review's text follows.

L-2 review: negative controls on the correction in discovery.ts.

Each mutant is one change to the head's discovery.ts. It is run against (a) the candidate's unit file
l2-in-flight.test.ts (72 tests) and (b) this review's unit probe zz-review-l2.test.ts (6 tests), and the tests that
fail are listed. Set R reproduces the candidate's eleven mutations (same edits as l-2-evidence/tools/mutations.py);
set V is this review's own. The file is restored after every run and compared byte for byte at the end.

Usage: mutation-unit.py <scratch worktree with dependencies and the probe files copied in> <out dir>
REVIEW_ONLY_PROBE=1 runs the review probe only (the second pass, after the probe's oracle was strengthened)."""
import collections, hashlib, json, os, pathlib, re, subprocess, sys

ROOT = pathlib.Path(sys.argv[1])
OUT = pathlib.Path(sys.argv[2])
SRC = ROOT / "apps/composer/experimental/workspace/discovery.ts"
head = SRC.read_bytes()
text = head.decode("utf-8")
assert hashlib.sha1(b"blob %d\0" % len(head) + head).hexdigest() == "a7fb3e6b29a7c751144a694836070605787a99e8", "not the head's discovery.ts"

CONFIRM_IF = "if (JSON.stringify(late) === JSON.stringify(record) && JSON.stringify(promotionState(ctx.loaded)) === gate)"
OK_RET = " return { ok: true, definition: c, generation: record.generation };"
CONFIRM = "    " + CONFIRM_IF + OK_RET
SNAP = "    const gate = JSON.stringify(promotionState(ctx.loaded));\n    const e = await eligibilityOf(ctx, c, record);"
AFTER_1 = "  const after = await authorizeReference(ctx, ref);\n"
AFTER_2 = "  if (!after.ok) return { ok: false, code: after.code, reason: after.reason, ...(after.reasons ? { reasons: after.reasons } : {}) };\n"
AFTER = AFTER_1 + AFTER_2
SECOND = "    if (evaluation === 2) return"
NEXT = "    record = late;\n"
SHOW = "  const shown = await host.show(c.id, { data: input.data, ...(input.state ? { state: input.state } : {}) });\n"
LATE = "    const late = await ctx.authority.read();\n"
SECOND_LINE = "    if (evaluation === 2) return { ok: false, code: \"ineligible\", reason: `${c.name} v${c.version} is not authorized now: this device’s approvals or block information changed while it was being checked`, generation: late.generation };\n"

MUTANTS = [
    # --- R: the candidate's eleven, reproduced
    ("R-M1 resolve does not authorize again after host.show", [(AFTER, "")]),
    ("R-M2 resolve authorizes again only after looking at the host's answer", [(AFTER, ""), ("  const components = shown.instance.messages", AFTER + "  const components = shown.instance.messages")]),
    ("R-M3 no confirmation: an eligible evaluation answers ok at once", [(CONFIRM, CONFIRM.replace(CONFIRM_IF, "if (true)"))]),
    ("R-M4 the confirmation compares the authority only", [(CONFIRM, CONFIRM.replace(" && JSON.stringify(promotionState(ctx.loaded)) === gate", ""))]),
    ("R-M5 the confirmation compares the gate only", [(CONFIRM, CONFIRM.replace("JSON.stringify(late) === JSON.stringify(record) && ", ""))]),
    ("R-M6 the authority is compared by generation, not as the whole record", [(CONFIRM, CONFIRM.replace("JSON.stringify(late) === JSON.stringify(record)", "late.generation === record.generation"))]),
    ("R-M7 the gate's state is taken after the evaluation, not before it", [(SNAP, "    const e = await eligibilityOf(ctx, c, record);\n    const gate = JSON.stringify(promotionState(ctx.loaded));")]),
    ("R-M8 any difference refuses at once (no second evaluation)", [(SECOND, "    if (evaluation >= 1) return")]),
    ("R-M9 the second evaluation uses the first read, not what holds then", [(NEXT, "")]),
    ("R-M10 a third evaluation is allowed", [(SECOND, "    if (evaluation === 3) return")]),
    ("R-M11 a refusal is confirmed: an ineligible answer from a changed read becomes ok on the second evaluation", [("    if (!e.eligible) return {", "    if (!e.eligible && evaluation === 2) return {")]),
    # --- V: this review's own
    ("V-01 the confirmation accepts either record being unchanged (&& becomes ||)", [(CONFIRM, CONFIRM.replace(") && JSON", ") || JSON"))]),
    ("V-02 the authority is compared by its withdrawals only (approvals and history ignored)", [(CONFIRM, CONFIRM.replace("JSON.stringify(late) === JSON.stringify(record)", "JSON.stringify(late.withdrawn) === JSON.stringify(record.withdrawn)"))]),
    ("V-03 the gate is compared by whether it is known only (its entries and conflicts ignored)", [
        ("    const gate = JSON.stringify(promotionState(ctx.loaded));", "    const gate = JSON.stringify(promotionState(ctx.loaded).known);"),
        ("JSON.stringify(promotionState(ctx.loaded)) === gate", "JSON.stringify(promotionState(ctx.loaded).known) === gate"),
    ]),
    ("V-04 the second evaluation is not confirmed: after one difference, the next eligible evaluation answers ok", [
        (LATE, "    if (evaluation === 2) return { ok: true, definition: c, generation: record.generation };\n" + LATE),
    ]),
    ("V-05 a second difference answers ok instead of refusing", [(SECOND_LINE, "    if (evaluation === 2) return { ok: true, definition: c, generation: late.generation };\n")]),
    ("V-06 the confirming authority read is made before the evaluation, not after it", [
        (SNAP + "\n", "    const late = await ctx.authority.read();\n" + SNAP + "\n"),
        ("    if (!e.eligible) return { ok: false, code: \"ineligible\", reason: `${c.name} v${c.version} is not eligible for agents now`, reasons: e.reasons, generation: record.generation };\n" + LATE,
         "    if (!e.eligible) return { ok: false, code: \"ineligible\", reason: `${c.name} v${c.version} is not eligible for agents now`, reasons: e.reasons, generation: record.generation };\n"),
    ]),
    ("V-07 the gate is confirmed before the confirming authority read, not after it", [
        (LATE, "    const gateNow = JSON.stringify(promotionState(ctx.loaded));\n" + LATE),
        ("JSON.stringify(promotionState(ctx.loaded)) === gate", "gateNow === gate"),
    ]),
    ("V-08 resolve authorizes again before host.show, not after it", [(AFTER, ""), (SHOW, AFTER + SHOW)]),
    ("V-09 resolve authorizes again while the host renders (concurrently), not after it", [
        (SHOW + "  // L-2: rendering is asynchronous. Authorize again before the host's answer is looked at (session.ts's order), so\n  // nothing rendered across a change is returned. This host is the call's own and is discarded with it.\n" + AFTER_1,
         "  const [shown, after] = await Promise.all([host.show(c.id, { data: input.data, ...(input.state ? { state: input.state } : {}) }), authorizeReference(ctx, ref)]);\n"),
    ]),
    ("V-10 resolve authorizes again only when the host accepted the rendering", [(AFTER_1, "  const after = shown.ok ? await authorizeReference(ctx, ref) : auth;\n")]),
    ("V-11 resolve authorizes again but refuses only when the host refused too", [(AFTER_2, AFTER_2.replace("if (!after.ok)", "if (!after.ok && !shown.ok)"))]),
    ("V-12 resolve's refusal after rendering drops the eligibility reasons", [(AFTER_2, "  if (!after.ok) return { ok: false, code: after.code, reason: after.reason };\n")]),
    ("V-13 resolve's refusal after rendering is reported as the host's (code refused)", [(AFTER_2, AFTER_2.replace("code: after.code", 'code: "refused"'))]),
    ("V-14 resolve's refusal after rendering still returns the messages", [(AFTER_2, "  if (!after.ok) return { ok: false, code: after.code, reason: after.reason, ...(after.reasons ? { reasons: after.reasons } : {}), ...(shown.ok ? { messages: shown.instance.messages } : {}) } as Resolution;\n")]),
    ("V-15 resolve authorizes another reference again (the definition's hash is not re-checked: unknown and altered pass)", [
        (AFTER_2, AFTER_2.replace("if (!after.ok)", 'if (!after.ok && after.code === "ineligible")')),
    ]),
    ("V-16 the confirmation is skipped for a version with no block entry (the gate compared only for promoted compositions)", [
        (CONFIRM, CONFIRM.replace("JSON.stringify(promotionState(ctx.loaded)) === gate", "(!promotionOf(ctx.loaded, c.id) || JSON.stringify(promotionState(ctx.loaded)) === gate)")),
        ("promotionBlockers, promotionState,", "promotionBlockers, promotionOf, promotionState,"),
    ]),
    ("V-17 the second evaluation keeps the first evaluation's gate state for its confirmation", [
        ("  let record = await ctx.authority.read();\n", "  let record = await ctx.authority.read();\n  let gate0: string | null = null;\n"),
        ("    const gate = JSON.stringify(promotionState(ctx.loaded));", "    const gate = (gate0 ??= JSON.stringify(promotionState(ctx.loaded)));"),
    ]),
    ("V-18 an authority read that throws at the confirmation is taken as no change", [
        (LATE, "    const late = await ctx.authority.read().catch(() => record);\n"),
    ]),
    # --- second round (the targeted review): aimed at the three new tests G1, R6 and R7
    ("V-19 at the second evaluation only, the gate is confirmed before the confirming authority read", [
        (LATE, "    const gateEarly = evaluation === 2 ? JSON.stringify(promotionState(ctx.loaded)) : null;\n" + LATE),
        ("JSON.stringify(promotionState(ctx.loaded)) === gate", "(gateEarly ?? JSON.stringify(promotionState(ctx.loaded))) === gate"),
    ]),
    ("V-21 a throw inside resolve's second authorization is taken as the first authorization's answer", [(AFTER_1, "  const after = await authorizeReference(ctx, ref).catch(() => auth);\n")]),
    ("V-22 at the second evaluation only, a confirming authority read that throws is taken as no change", [
        (LATE, "    const late = await ctx.authority.read().catch((e) => { if (evaluation === 2) return record; throw e; });\n"),
    ]),
]

def run(test, report):
    p = subprocess.run(["npx", "vitest", "run", f"experimental/workspace/{test}", "--reporter=json", f"--outputFile={report}"], cwd=ROOT / "apps/composer", capture_output=True, text=True, timeout=1800)
    try:
        d = json.loads(pathlib.Path(report).read_text())
        tests = [a for f in d["testResults"] for a in f["assertionResults"]]
        if not tests:
            return None, f"(no tests ran: exit {p.returncode}: {(d['testResults'][0].get('message') or '')[:200]})"
        return tests, None
    except Exception as e:
        return None, f"(no report: exit {p.returncode}: {e}: {p.stdout[-300:]})"

survived_candidate, survived_probe = [], []
try:
    for name, edits in MUTANTS:
        t = text
        for old, new in edits:
            assert t.count(old) == 1, (name, old[:60], t.count(old))
            t = t.replace(old, new)
        SRC.write_text(t, encoding="utf-8")
        slug = name.split()[0]
        print(name, flush=True)
        tests, err = (None, "(not run in this pass: REVIEW_ONLY_PROBE)") if os.environ.get("REVIEW_ONLY_PROBE") else run("l2-in-flight.test.ts", OUT / f"{slug}-candidate.json")
        if err:
            print(f"    candidate's unit file: {err}")
        else:
            failed = [a for a in tests if a["status"] != "passed"]
            ids = collections.Counter(re.match(r"[A-Z]\d+[a-z]?", a["title"]).group(0) for a in failed)
            print(f"    candidate's {len(tests)}: {'caught' if failed else 'NOT CAUGHT'} ({len(failed)} fail) {dict(sorted(ids.items()))}")
            for a in failed:
                if a["title"][:2] in ("G1", "R6", "R7") and "astryx at A2UI 0.9.1" in " ".join(a["ancestorTitles"]):
                    print("        " + a["title"][:2] + ": " + a["failureMessages"][0].split("\n")[0][:170])
            if not failed: survived_candidate.append(slug)
        tests, err = run("zz-review-l2.test.ts", OUT / f"{slug}-probe.json")
        if err:
            print(f"    review probe: {err}")
        else:
            failed = [a["ancestorTitles"][-1] for a in tests if a["status"] != "passed"]
            print(f"    review probe's {len(tests)}: {'caught' if failed else 'NOT CAUGHT'} ({len(failed)} fail) {failed}")
            if not failed: survived_probe.append(slug)
        sys.stdout.flush()
finally:
    SRC.write_bytes(head)
assert SRC.read_bytes() == head
print(f"\nnot caught by the candidate's unit file: {survived_candidate or 'none'}")
print(f"not caught by the review probe: {survived_probe or 'none'}")
print("discovery.ts restored byte for byte")
