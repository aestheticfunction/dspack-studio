import subprocess, sys, shutil, os, re
os.chdir(sys.argv[1])
D="src/agent/discovery.ts"; E="src/execution.ts"
T="test/s3-core.test.ts test/s3-mcp.test.ts test/s3-discovery.test.ts"
MU = [
 ("Y1 the transition is never read", D, "transition: a.toolchain.transition }", "transition: false }", T),
 ("Y2 every credential is treated as fully scoped", D, "scopes: JSON.parse(c.scopes_json) as string[]", 'scopes: ["discover", "session", "act"] as string[]', T),
 ("Y3 the session scope is not required (act alone suffices)", E, 'const needs: Scope[] = ["session"];', "const needs: Scope[] = [];", T),
 ("Y4 a missing scope is named before a missing contract", D, 'const stopped = confirmation !== "reviewed" ? "no-confirmation-contract" : missing.length > 0 ? "forbidden" : standing.transition ? "authority-unavailable" : null;', 'const stopped = missing.length > 0 ? "forbidden" : confirmation !== "reviewed" ? "no-confirmation-contract" : standing.transition ? "authority-unavailable" : null;', T),
 ("Y5 a pending transition is named before a missing scope", D, 'missing.length > 0 ? "forbidden" : standing.transition ? "authority-unavailable" : null;', 'standing.transition ? "authority-unavailable" : missing.length > 0 ? "forbidden" : null;', T),
 ("Y6 publication standing replaced by row existence", D, 'return pubs.some((pub) => this.core.publicationState(tx, pub, p.pins) === "live");', "return pubs.length > 0;", T),
 ("Y7 the stopping code is not reported", D, "  if (ready && stopped !== null) code = stopped;\n", "", T),
 ("Y8 a pending transition makes the task not ready (structure misreported)", D, "  const executable = ready && stopped === null;", "  if (standing.transition) ready = false;\n  const executable = ready && stopped === null;", T),
]
only = sys.argv[2:]
for name, f, old, new, tests in MU:
    if only and name.split()[0] not in only: continue
    src = open(f).read()
    if src.count(old) != 1:
        print((name, f"NOT APPLIED ({src.count(old)} matches)"), flush=True); continue
    shutil.copy(f, f + ".orig")
    try:
        open(f, "w").write(src.replace(old, new))
        r = subprocess.run(f"npx vitest run {tests} 2>&1 | tail -700", shell=True, capture_output=True, text=True, timeout=1500)
        t = re.sub(r"\x1b\[[0-9;]*m", "", r.stdout)
        failed = sorted(set(re.findall(r"×\s+(.*?)(?:\s+\d+ms)?$", t, re.M)))
        summary = re.findall(r"Tests\s+(.*)", t)
        print((name, "KILLED" if "failed" in " ".join(summary) else "SURVIVED", summary[-1] if summary else t[-300:], [x[:150] for x in failed[:4]]), flush=True)
    finally:
        shutil.move(f + ".orig", f)
