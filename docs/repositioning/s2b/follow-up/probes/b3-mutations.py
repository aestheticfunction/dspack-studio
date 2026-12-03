import subprocess, sys, shutil, os, re
os.chdir(sys.argv[1])
A="test/s2b-alarm.test.ts"; AR="test/s2b-alarm-runtime.test.ts"; ST="test/s2b-settlement.test.ts"; CF="test/s2b-confirmation.test.ts"; CAP="test/s2b-capacity.test.ts"; EP="test/s2b-epoch.test.ts"; CO="test/s2b-corrections.test.ts"
ALL="test/s2b-*.test.ts"
M = [
 ("X1 no alarm in the acceptance's own turn", "src/execution.ts", 'if ((result as { commitment?: unknown }).commitment) await this.rearm();', '', 1, f"{A}"),
 ("X2 acceptance alarm one turn late", "src/execution.ts", 'if ((result as { commitment?: unknown }).commitment) await this.rearm();', 'if ((result as { commitment?: unknown }).commitment) { await new Promise((r) => setTimeout(r, 0)); await this.rearm(); }', 1, f"{A}"),
 ("X3 the alarm does not re-arm after its run", "src/project.ts", 'await this.exec.rearm(floor);', '', 1, f"{A} {AR}"),
 ("X4 no same-turn arm after claim/outcome/failure", "src/execution.ts", 'this.rearm().catch((error) => log("error", { op: "execution.arm", errorClass: errorClass(error) }));', '', 1, f"{A}"),
 ("X5 a row failure stops the batch", "src/execution.ts", 'this.rowFailed(row.key, error, cfg);', 'throw error;', 1, f"{A}"),
 ("X6 a stale attempt's answer is recorded (M6)", "src/execution.ts", 'if (outbox.state !== "invoking" || outbox.attempts !== attempts) return;', 'if (outbox.state !== "invoking") return;', 1, f"{A}"),
 ("X7 invalid setting arms 'now'", "src/execution.ts", 'valid ? Math.max(execution, now) : now + RECOVERY.maxMs', 'Math.max(execution, now)', 1, f"{A} {AR}"),
 ("X8 no recovery floor after a failed run", "src/project.ts", 'const floor = recoveryFloor(this.failedRuns);', 'const floor = 0;', 1, f"{A}"),
 ("X9 a requested 'succeeded' fences", "src/execution.ts", 'if (st.requested === "failed") return callAdapter(', 'if (st.requested) return callAdapter(', 1, f"{ST}"),
 ("X10 expectedStatus ignored (M1)", "src/execution.ts", 'if (c.status !== expected) throw new Refusal("conflict", [{ field: "expectedStatus", code: "mismatch" }]);', '', 1, f"{ST}"),
 ("X11 a fenced dispatch is not attributed to the person", "src/execution.ts", "VALUES (?, 'failed', 'person', 'fenced', ?, ?)`, key, fencer.actor_id, seq);", "VALUES (?, 'failed', 'adapter', 'fenced', ?, ?)`, key, null, seq);", 1, f"{ST}"),
 ("X12 an exhausted intent is applied", "src/execution.ts", "SET state = 'no-evidence', evidence = 'exhausted'", "SET state = 'applied', evidence = 'exhausted'", 1, f"{ST} {A}"),
 ("X13 settlement finalize without evidence", "src/execution.ts", 'const evidence = st.requested === "failed" ? answer.state === "fenced" || answer.state === "failed-no-effect" : this.sameEntity(answer, entity, details);', 'const evidence = true;', 1, f"{ST}"),
 ("X14 issuance does not compare the data", "src/execution.ts", 'if (Object.entries(c.snapshot.data).some(([k, v]) => canonical(b.data?.[k]) !== canonical(v))) throw new Refusal("ineligible", [{ field: "data", code: "mismatch" }], 0, { reason: "confirmation" });', '', 1, f"{CF}"),
 ("X15 issuance does not check shown tokens", "src/execution.ts", 'if (c.snapshot.shown.some((t) => !shows(text, t))) throw new Refusal("ineligible", [{ field: "reference", code: "mismatch" }], 0, { reason: "confirmation" });', '', 1, f"{CF}"),
 ("X16 acceptance does not re-derive the confirmation", "src/execution.ts", 'confirmed.confirmation_json !== now || ', '', 1, f"{CF}"),
 ("X17 success with other parameters is evidence (hotel)", "src/execution.ts", ' && same(["hotelId", "checkIn", "checkOut", "guests", "nights", "total", "currency"])', '', 1, f"{CF}"),
 ("X18 the person's choice need not be the held hotel", "src/tasks.ts", 'if (chosen.payload.hotelId !== intent.hotel_id) return { refusal: "selection" };', '', 1, f"{CF}"),
 ("X19 hotel payload need not be the confirmed hotel (M3)", "src/tasks.ts", 'if (s.payload.hotelId !== c.snapshot.parameters.hotelId) return { refusal: "intent" };', '', 1, f"{CF} {CAP}"),
 ("X20 no limit on open commitments (M4)", "src/execution.ts", 'if (open >= BOUNDS.openPerProject) return refuse(new Refusal("capacity", [], 0, { reason: "operation" }));', '', 1, f"{CAP}"),
 ("X21 open-commitment limit off by one", "src/execution.ts", 'if (open >= BOUNDS.openPerProject) return refuse(', 'if (open > BOUNDS.openPerProject) return refuse(', 1, f"{CAP}"),
 ("X22 no limit on sessions per credential (M5)", "src/execution.ts", 'if (open >= BOUNDS.sessionsPerCredential) throw new Refusal("capacity", [], 0, { reason: "session" });', '', 1, f"{CAP}"),
 ("X23 no limit on surfaces per session", "src/execution.ts", 'if (count >= BOUNDS.surfacesPerSession) throw new Refusal("capacity", [], 0, { reason: "surface" });', '', 1, f"{CAP}"),
 ("X24 no record limits (tool and action)", "src/execution.ts", 'if (n >= BOUNDS.recordsPerSession) throw new Refusal("capacity", [], 0, { reason: "session" });', '', 2, f"{CAP}"),
 ("X25 session of an older epoch stays live (M7)", "src/execution.ts", 'if (s.toolchain_epoch !== this.core.seenEpoch(r)) throw new Refusal("expired", [], 0, { reason: "toolchain" });', '', 1, f"{EP}"),
 ("X26 surface of an older epoch accepted (M10)", "src/execution.ts", 'if (surface.toolchain_epoch !== this.core.seenEpoch(tx)) return refuse(new Refusal("expired", [], 0, { reason: "toolchain" }));', '', 1, f"{ALL}"),
 ("X27 a refused scope is not audited", "src/execution.ts", 'this.audit(tx, c.credential_id, op, sessionId, null, "forbidden");\n      return new Refusal("forbidden");', 'return new Refusal("forbidden");', 1, f"{CO}"),
]
only = sys.argv[2:]
for name, f, old, new, count, tests in M:
    if only and name.split()[0] not in only: continue
    src = open(f).read()
    if src.count(old) != count:
        print((name, f"NOT APPLIED ({src.count(old)} matches)"), flush=True); continue
    shutil.copy(f, f + ".orig")
    try:
        open(f, "w").write(src.replace(old, new))
        r = subprocess.run(f"npx vitest run {tests} 2>&1 | tail -400", shell=True, capture_output=True, text=True, timeout=900)
        t = re.sub(r"\x1b\[[0-9;]*m", "", r.stdout)
        failed = re.findall(r"×\s+(.*)", t)
        summary = re.findall(r"Tests\s+(.*)", t)
        print((name, "KILLED" if "failed" in " ".join(summary) else "SURVIVED", summary[-1] if summary else t[-300:], [x[:110] for x in failed[:2]]), flush=True)
    finally:
        shutil.move(f + ".orig", f)
