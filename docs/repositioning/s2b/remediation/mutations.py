"""
Failing-first controls for the S2b remediation (docs/repositioning/s2b/remediation/README.md).

Each control removes or weakens one remediation check in the source, runs the named test files, and restores the
source. A control is KILLED when at least one test fails, SURVIVED otherwise. Run from apps/authority:

    python3 ../../docs/repositioning/s2b/remediation/mutations.py [ID ...]

The original source is restored after each control, also on error; never commit while a control is running.
"""
import os, re, shutil, subprocess, sys

SETTLE = "test/s2b-settlement.test.ts"
CONF = "test/s2b-confirmation.test.ts"
ALARM = "test/s2b-alarm.test.ts"
CAP = "test/s2b-capacity.test.ts"
EPOCH = "test/s2b-epoch.test.ts"
CORR = "test/s2b-corrections.test.ts"
CORR_RT = "test/s2b-corrections-runtime.test.ts"
C = [
  # B1: a settlement is authorized in the person's own commit before anything reaches the adapter.
  ("B1-1", "nothing is checked before the intent and its adapter call (the reviewed ordering's effect)", "src/project.ts",
   "          this.exec.settlementCheck(tx, key!, b.expectedStatus);\n", "", [SETTLE]),
  ("B1-2", "M1: the status the person saw is not restated", "src/execution.ts",
   '    if (c.status !== expected) throw new Refusal("conflict", [{ field: "expectedStatus", code: "mismatch" }]);\n', "", [SETTLE]),
  ("B1-3", "a second settlement may open while one is open", "src/execution.ts",
   """    if (tx.one(`SELECT 1 AS x FROM settlements WHERE key = ? AND state = 'authorized'`, key)) throw new Refusal("conflict", [], 0, { reason: "settlement" });\n""", "", [SETTLE]),
  ("B1-4", "a final commitment can be settled again", "src/execution.ts",
   '    if (c.status === "succeeded" || c.status === "failed") throw new Refusal("conflict", [], 0, { reason: "status" });\n', "", [SETTLE]),
  ("B1-5", "the person's word moves the commitment without the adapter's evidence", "src/execution.ts",
   '      const evidence = st.requested === "failed" ? answer.state === "fenced" || answer.state === "failed-no-effect" : this.sameEntity(answer, entity, details);',
   "      const evidence = true;", [SETTLE]),
  ("B1-6", "the adapter is asked for an intent that is no longer open", "src/execution.ts",
   '    if (!st || st.state !== "authorized") return null;\n    const c = this.store.one<CommitmentRow & { payload_json: string }>',
   '    if (!st) return null;\n    const c = this.store.one<CommitmentRow & { payload_json: string }>', [SETTLE]),
  ("B1-7", "an intent whose request ended is never completed by the alarm", "src/project.ts",
   '          await step("commitment.settle", () => this.exec.drainSettlements());\n', "", [SETTLE]),
  ("B1-8", "a dispatch answered 'fenced' is not attributed to the person whose intent fenced it", "src/execution.ts",
   """answer.state === "fenced" ? tx.one<{ settlement_id: string; actor_id: string; state: string }>(""", """answer.state === "never" ? tx.one<{ settlement_id: string; actor_id: string; state: string }>(""", [SETTLE]),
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
  # B3: the alarm keeps working when part of it fails (test/s2b-alarm.test.ts).
  ("B3-1", "M2: the acceptance does not arm the alarm in its own turn", "src/execution.ts",
   "    if ((result as { commitment?: unknown }).commitment) await this.rearm();\n", "", [ALARM]),
  ("B3-2", "the acceptance arms the alarm, but only after a yield", "src/execution.ts",
   "    if ((result as { commitment?: unknown }).commitment) await this.rearm();\n",
   "    if ((result as { commitment?: unknown }).commitment) {\n      await Promise.resolve();\n      await this.rearm();\n    }\n", [ALARM]),
  ("B3-3", "a recorded outcome does not arm the alarm in its own turn", "src/execution.ts",
   "    this.recordOutcome(claimed.commitment.key, claimed.attempts, answer, source, cfg);\n    this.armNow();\n",
   "    this.recordOutcome(claimed.commitment.key, claimed.attempts, answer, source, cfg);\n", [ALARM]),
  ("B3-4", "M9: the alarm does not re-arm after its run", "src/project.ts",
   "          await this.exec.rearm(floor);\n", "", [ALARM]),
  ("B3-5", "an early row's exception ends the run (no per-row isolation)", "src/execution.ts",
   "      try {\n        await this.dispatchOne(row.key, cfg, bound);\n      } catch (error) {\n        this.rowFailed(row.key, error, cfg);\n      }\n",
   "      await this.dispatchOne(row.key, cfg, bound);\n", [ALARM]),
  ("B3-6", "a queue's exception ends the run (no per-queue isolation)", "src/project.ts",
   "          failed++;\n          log(\"error\", { op, errorClass: errorClass(error) });\n",
   "          failed++;\n          throw error;\n", [ALARM]),
  ("B3-7", "storage damage is treated as transient", "src/execution.ts",
   "    const corruption = error instanceof Corrupt || error instanceof SyntaxError || error instanceof TypeError;",
   "    const corruption = false as boolean;", [ALARM]),
  ("B3-8", "a queue starves: the batch is the oldest accepted, whatever failed", "src/execution.ts",
   "ORDER BY CASE WHEN state = 'invoking' THEN lease_until_ms ELSE next_attempt_ms END, accepted_seq LIMIT ?", "ORDER BY accepted_seq LIMIT ?", [ALARM]),
  ("B3-9", "no recovery floor: a failed run is rescheduled at once", "src/execution.ts",
   "export const recoveryFloor = (failedRuns: number) => (failedRuns <= 0 ? 0 : Math.min(RECOVERY.baseMs * 2 ** (failedRuns - 1), RECOVERY.maxMs));",
   "export const recoveryFloor = (failedRuns: number) => (failedRuns <= 0 ? 0 : 0);", [ALARM]),
  ("B3-10", "an invalid execution setting still arms execution (a loop of empty alarms)", "src/execution.ts",
   "...(pending ? [valid ? Math.max(execution, now) : now + RECOVERY.maxMs] : [])", "...(pending ? [Math.max(execution, now)] : [])", [ALARM]),
  ("B3-11", "M6: a stale attempt's answer is recorded", "src/execution.ts",
   'if (outbox.state !== "invoking" || outbox.attempts !== attempts) return;', 'if (outbox.state !== "invoking") return;', [ALARM]),
  ("B3-12", "a transiently failing row is retried without bound", "src/execution.ts",
   '        if (attempts >= BOUNDS.attempts) return lock("error");\n', "", [ALARM]),
  ("B3-13", "a settlement intent is retried without bound", "src/execution.ts",
   "          if (r.attempts >= BOUNDS.attempts) {", "          if (false as boolean) {", [ALARM]),
  ("B3-15", "a claim does not arm the alarm in its own turn (its lease)", "src/execution.ts",
   "    // The claim's lease is armed with the claim: a crash during the call is recovered when the lease ends.\n    this.armNow();\n", "", [ALARM]),
  ("B3-14", "a failing row is not rescheduled (it stays due)", "src/execution.ts",
   "        else tx.run(`UPDATE execution_outbox SET state = 'scheduled', attempts = ?, next_attempt_ms = ?, last_code = 'error' WHERE key = ?`, attempts, at, key);",
   "        else tx.run(`UPDATE execution_outbox SET state = 'scheduled', attempts = ?, last_code = 'error' WHERE key = ?`, attempts, key);", [ALARM]),
  # Capacity (test/s2b-capacity.test.ts): each bound, its release and its boundary.
  ("C-1", "M5: no limit on open sessions per credential", "src/execution.ts",
   '        if (open >= BOUNDS.sessionsPerCredential) throw new Refusal("capacity", [], 0, { reason: "session" });\n', "", [CAP]),
  ("C-2", "an ended session still holds its place", "src/execution.ts",
   "WHERE credential_id = ? AND ended_seq IS NULL AND expires_at_ms > ?`", "WHERE credential_id = ? AND expires_at_ms > ?`", [CAP]),
  ("C-3", "an expired session still holds its place", "src/execution.ts",
   "WHERE credential_id = ? AND ended_seq IS NULL AND expires_at_ms > ?`", "WHERE credential_id = ? AND ended_seq IS NULL AND ? > 0`", [CAP]),
  ("C-4", "M4: no limit on open commitments", "src/execution.ts",
   '    if (open >= BOUNDS.openPerProject) return refuse(new Refusal("capacity", [], 0, { reason: "operation" }));\n', "", [CAP]),
  ("C-5", "an unknown outcome does not hold its place", "src/execution.ts",
   "SELECT COUNT(*) AS n FROM commitments WHERE status IN ('pending', 'unknown')`)!.n;", "SELECT COUNT(*) AS n FROM commitments WHERE status = 'pending'`)!.n;", [CAP]),
  ("C-6", "no limit on action records per session", "src/execution.ts",
   "FROM action_records WHERE session_id = ?`, s.session_id)!.n;\n        if (n >= BOUNDS.recordsPerSession)", "FROM action_records WHERE session_id = ?`, s.session_id)!.n;\n        if (n < 0)", [CAP]),
  ("C-7", "no limit on tool records per session", "src/execution.ts",
   "FROM tool_records WHERE session_id = ?`, s.session_id)!.n;\n        if (n >= BOUNDS.recordsPerSession)", "FROM tool_records WHERE session_id = ?`, s.session_id)!.n;\n        if (n < 0)", [CAP]),
  ("C-8", "no limit on surfaces per session", "src/execution.ts",
   '        if (count >= BOUNDS.surfacesPerSession) throw new Refusal("capacity", [], 0, { reason: "surface" });\n', "", [CAP]),
  ("C-9", "M3: the reserve payload need not name the confirmed hotel", "src/tasks.ts",
   '      if (s.payload.hotelId !== c.snapshot.parameters.hotelId) return { refusal: "intent" };\n', "", [CAP]),
  ("C-10", "the outcome of an accepted commitment is not recorded when the session's records are full", "src/execution.ts",
   "      const tool = (ok: boolean, code: string | null, output: Json) => tx.run(",
   "      const tool = (ok: boolean, code: string | null, output: Json) => tx.one<{ n: number }>(`SELECT COUNT(*) AS n FROM tool_records WHERE session_id = ?`, c.session_id)!.n >= BOUNDS.recordsPerSession ? undefined : tx.run(", [CAP]),
  # The reviewer's M7 and M10 (test/s2b-epoch.test.ts); M10 is expected to survive the whole S2b suite (equivalent).
  ("E-1", "M7: a session of an older toolchain epoch stays live", "src/execution.ts",
   '    if (s.toolchain_epoch !== this.core.seenEpoch(r)) throw new Refusal("expired", [], 0, { reason: "toolchain" });\n', "", [EPOCH]),
  ("E-2", "M10: a surface of an older toolchain epoch is accepted (equivalent: see s2b-epoch.test.ts)", "src/execution.ts",
   '    if (surface.toolchain_epoch !== this.core.seenEpoch(tx)) return refuse(new Refusal("expired", [], 0, { reason: "toolchain" }));\n', "", ["s2b-"]),
  # The related corrections (test/s2b-corrections.test.ts, test/s2b-corrections-runtime.test.ts).
  ("K-1", "a refused scope is thrown inside its commit again (its audit row rolls back)", "src/execution.ts",
   '      return new Refusal("forbidden");\n', '      throw new Refusal("forbidden");\n', [CORR]),
  ("K-2", "a tool that answered a failure is audited as ok", "src/execution.ts",
   'outcome: r.ok ? "ok" : r.code, ', "", [CORR]),
  ("K-3", "a tool call does not check the session's publications", "src/execution.ts",
   '          if (!pub || this.core.publicationState(tx, pub, pinsFor.get(r.publication_id) ?? "") !== "live") throw new Refusal("not-published");\n', "", [CORR]),
  ("K-4", "an AG-UI refusal drops the detail again", "src/index.ts",
   'actionId: detail?.key ?? runId, code: r.refusal?.code ?? "refused", ...(detail ?? {})', 'actionId: runId, code: r.refusal?.code ?? "refused"', [CORR_RT]),
  ("K-5", "the stream passes a key of any form", "src/refusals.ts",
   'if (typeof x.key === "string" && keyForm.test(x.key)) out.key = x.key;', 'if (typeof x.key === "string") out.key = x.key;', [CORR]),
  ("K-6", "the stream passes a reason outside the vocabulary", "src/refusals.ts",
   'if ((DETAIL_REASONS as readonly unknown[]).includes(x.reason)) out.reason', 'if (typeof x.reason === "string") out.reason', [CORR]),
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
