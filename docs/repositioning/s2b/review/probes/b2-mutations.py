import subprocess, sys, shutil, os, re, json
os.chdir(sys.argv[1])
M = [
 ("M1 settlement ignores expectedStatus", "src/execution.ts", 'if (c!.status !== expected) throw new Refusal("conflict", [{ field: "expectedStatus", code: "mismatch" }]);', ''),
 ("M2 no alarm scheduled in the acceptance's own turn", "src/execution.ts", 'if ((result as { commitment?: unknown }).commitment) await this.rearm();', ''),
 ("M3 hotel confirmation need not name the held intent's hotel", "src/tasks.ts", 'if (!intent || s.payload.hotelId !== intent.hotel_id) return { refusal: "intent" };', 'if (!intent) return { refusal: "intent" };'),
 ("M4 no limit on open commitments", "src/execution.ts", 'if (open >= BOUNDS.openPerProject) return refuse(new Refusal("capacity", [], 0, { reason: "operation" }));', ''),
 ("M5 no limit on open sessions per credential", "src/execution.ts", 'if (open >= BOUNDS.sessionsPerCredential) throw new Refusal("capacity", [], 0, { reason: "session" });', ''),
 ("M6 a stale attempt's answer is recorded", "src/execution.ts", 'if (outbox.state !== "invoking" || outbox.attempts !== attempts) return;', 'if (outbox.state !== "invoking") return;'),
 ("M7 a session of an older toolchain epoch stays live", "src/execution.ts", 'if (s.toolchain_epoch !== this.core.seenEpoch(r)) throw new Refusal("expired", [], 0, { reason: "toolchain" });', ''),
 ("M8 an expired session stays live", "src/execution.ts", 'if (Date.now() >= s.expires_at_ms) throw new Refusal("expired", [], 0, { reason: "session" });', ''),
 ("M9 the alarm does not re-arm after its run", "src/project.ts", '        await this.drainOutbox();\n      }\n      await this.exec.rearm();', '        await this.drainOutbox();\n      }'),
 ("M10 a surface of an older toolchain epoch is accepted", "src/execution.ts", 'if (surface.toolchain_epoch !== this.core.seenEpoch(tx)) return refuse(new Refusal("expired", [], 0, { reason: "toolchain" }));', ''),
]
only = sys.argv[2:] 
out = []
for name, f, old, new in M:
    if only and name.split()[0] not in only: continue
    src = open(f).read()
    if src.count(old) != 1:
        out.append((name, f"NOT APPLIED ({src.count(old)} matches)")); print(out[-1], flush=True); continue
    shutil.copy(f, f + ".orig")
    try:
        open(f, "w").write(src.replace(old, new))
        r = subprocess.run("npx vitest run test/s2b-*.test.ts 2>&1 | tail -400", shell=True, capture_output=True, text=True, timeout=900)
        t = re.sub(r"\x1b\[[0-9;]*m", "", r.stdout)
        failed = re.findall(r"(?:FAIL|×)\s+(.*)", t)
        summary = re.findall(r"Tests\s+(.*)", t)
        out.append((name, "KILLED" if "failed" in " ".join(summary) else "SURVIVED", summary[-1] if summary else t[-300:], sorted(set(x.split(" > ")[0].strip() for x in failed))[:4]))
    finally:
        shutil.move(f + ".orig", f)
    print(out[-1], flush=True)
