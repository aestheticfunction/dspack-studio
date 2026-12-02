"""
Failing-first controls for the S2b remediation (docs/repositioning/s2b/remediation/README.md).

Each control removes or weakens one remediation check in the source, runs the named test files, and restores the
source. A control is KILLED when at least one test fails, SURVIVED otherwise. Run from apps/authority:

    python3 ../../docs/repositioning/s2b/remediation/mutations.py [ID ...]

The original source is restored after each control, also on error; never commit while a control is running.
"""
import os, re, shutil, subprocess, sys

CONF = "test/s2b-confirmation.test.ts"
C = [
  # B2: the confirmation is bound to the server's own snapshot.
  ("B2-1", "issuance does not compare the agent's data with the snapshot", "src/execution.ts",
   '      if (Object.entries(c.snapshot.data).some(([k, v]) => canonical(b.data?.[k]) !== canonical(v))) throw new Refusal("ineligible", [{ field: "data", code: "mismatch" }], 0, { reason: "confirmation" });\n', "", [CONF]),
  ("B2-2", "issuance does not require the material details as visible text", "src/execution.ts",
   '      if (c.snapshot.shown.some((t) => !shows(text, t))) throw new Refusal("ineligible", [{ field: "reference", code: "mismatch" }], 0, { reason: "confirmation" });\n', "", [CONF]),
  ("B2-3", "the hotel the person chose need not be the one held", "src/tasks.ts",
   '      if (chosen.payload.hotelId !== intent.hotel_id) return { refusal: "selection" };\n', "", [CONF]),
  ("B2-4", "the checked project need not be the one reviewed", "src/tasks.ts",
   ' || !c || c.projectName !== m.projectName || c.owner !== m.owner || c.startDate !== m.startDate) return { refusal: "prerequisites" };',
   ') return { refusal: "prerequisites" };', [CONF]),
  ("B2-5", "acceptance does not derive the snapshot again or check the stored digest", "src/execution.ts",
   'if (!confirmed.confirmation_json || !confirmed.confirmation_sha256 || !digest || confirmed.confirmation_json !== now || digest.json !== confirmed.confirmation_json || digest.sha256 !== confirmed.confirmation_sha256) return refuse(new Refusal("ineligible", [], 0, { reason: "confirmation" }));',
   'void digest; void now;', [CONF]),
  ("B2-6", "the adapter is sent other parameters than the confirmed ones", "src/execution.ts",
   '      JSON.stringify(derived.details),\n', '      JSON.stringify("total" in derived.details ? { ...derived.details, total: 1 } : { ...derived.details, owner: "Someone Else" }),\n', [CONF]),
  ("B2-7", "an adapter's success need not carry the confirmed parameters", "src/execution.ts",
   ' && same(["hotelId", "checkIn", "checkOut", "guests", "nights", "total", "currency"]);', ";", [CONF]),
  ("B2-8", "completeness does not ask whether what was executed is what was confirmed", "src/execution.ts",
   "admissible: (key) => this.executedAsConfirmed(tx, key) }", "admissible: () => true }", [CONF]),
]

only = sys.argv[1:]
results = []
for cid, what, f, old, new, tests in C:
    if only and cid not in only:
        continue
    src = open(f).read()
    if src.count(old) != 1:
        results.append((cid, what, f"NOT APPLIED ({src.count(old)} matches)", ""))
        print(results[-1], flush=True)
        continue
    shutil.copy(f, f + ".orig")
    try:
        open(f, "w").write(src.replace(old, new))
        r = subprocess.run(["npx", "vitest", "run", *tests], capture_output=True, text=True, timeout=1200)
        t = re.sub(r"\x1b\[[0-9;]*m", "", r.stdout + r.stderr)
        summary = re.findall(r"^\s+Tests\s+(\d.*)$", t, re.M)
        failed = sorted(set(x.strip() for x in re.findall(r"×\s+(.*?)(?:\s+\d+ms)?$", t, re.M)))
        verdict = "KILLED" if summary and "failed" in summary[-1] else ("ERROR" if not summary else "SURVIVED")
        results.append((cid, what, verdict, summary[-1] if summary else t[-400:], failed[:3]))
    finally:
        shutil.move(f + ".orig", f)
    print(results[-1], flush=True)
