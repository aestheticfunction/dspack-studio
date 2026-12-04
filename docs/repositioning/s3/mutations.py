"""
Failing-first controls for S3 (docs/repositioning/s3/README.md, "Failing-first").

Each control removes or weakens one S3 protection in the source, runs the named test files, and restores the source.
A control is KILLED when at least one test fails, SURVIVED otherwise. Run from anywhere:

    python3 docs/repositioning/s3/mutations.py [M1 ...]

The original source is restored after each control, also on error; never commit while a control is running, and do
not run other suites at the same time (M10 and M11 change composer-core).
"""
import subprocess, sys, json, shutil, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
A = "apps/authority/src/agent/discovery.ts"
M = "apps/authority/src/agent/mcp.ts"
E = "apps/authority/src/execution.ts"
D = "packages/composer-core/src/discovery/index.ts"
MUTATIONS = [
  ("M1 commit re-check skipped (live = prepared)", A, "return prepared.filter((p) => {\n      const row", "return prepared.filter((p) => { return true;\n      const row", ["test/s3-discovery.test.ts", "test/s3-core.test.ts"]),
  ("M2 audience ignored in the commit", A, "AND audience_id = ? AND revoked_seq IS NULL ORDER BY seq DESC`, p.composition, p.version, p.protocol, audienceId", "AND revoked_seq IS NULL ORDER BY seq DESC`, p.composition, p.version, p.protocol", ["test/s3-discovery.test.ts"]),
  ("M3 private-input versions listed", A, "this.live(tx, c.audience_id, prepared).filter((p) => !p.privateInput && !p.unsafe)", "this.live(tx, c.audience_id, prepared).filter((p) => !p.unsafe)", ["test/s3-discovery.test.ts"]),
  # M4's pattern follows the S3 remediation's form of the same rule (remediation/README.md); the control is unchanged.
  ("M4 executable without a reviewed confirmation contract", A, "const stopped = confirmation !== \"reviewed\" ? \"no-confirmation-contract\" : ", "const stopped = ", ["test/s3-discovery.test.ts"]),
  ("M5 discover scope not required", A, "this.gate.authenticateFirst(a, \"discover\", op);\n    const prepared = await this.prepare(protocol ? [protocol] : PROTOCOLS);\n    return this.gate.decide(\n      a,\n      \"discover\",", "this.gate.authenticateFirst(a, null, op);\n    const prepared = await this.prepare(protocol ? [protocol] : PROTOCOLS);\n    return this.gate.decide(\n      a,\n      null,", ["test/s3-discovery.test.ts"]),
  ("M6 MCP completeness without the discover scope", E, "if (via === \"mcp\") this.authenticateFirst(a, \"discover\", op);", "", ["test/s3-mcp.test.ts"]),
  ("M7 Origin not checked", M, "if (origin !== null && !ctx.allowedOrigins.includes(origin))", "if (false)", ["test/s3-mcp.test.ts"]),
  ("M8 header mismatch not checked", M, "if (methodHeader === null || versionHeader === null || methodHeader !== method)", "if (false)", ["test/s3-mcp.test.ts"]),
  ("M9 unsupported version echoed", M, "{ requested: \"\", supported: [...MCP_SUPPORTED_VERSIONS] }", "{ requested, supported: [...MCP_SUPPORTED_VERSIONS] }", ["test/s3-mcp.test.ts"]),
  ("M10 ambiguity not detected", D, "if (new Set(s.candidates.filter((c) => c.meets).map((c) => c.reference.composition)).size > 1) return { ok: false, code: \"ambiguous\", candidates };", "", ["test/s3-discovery.test.ts"]),
  ("M11 private-input classification dropped", D, "return { ok: false, code: wouldMeet ? \"private-input-unsupported\" : \"none\", candidates };", "return { ok: false, code: \"none\", candidates };", ["test/s3-discovery.test.ts"]),
  ("M12 Mcp-Name not checked", M, "if (nameHeader === null || headerValue(nameHeader) !== name)", "if (false)", ["test/s3-mcp.test.ts"]),
  ("M13 free-text JSON-RPC id accepted", M, "if (!validId(msg.id)) return", "if (false) return", ["test/s3-mcp.test.ts"]),
]
only = sys.argv[1:] 
results = []
for name, f, old, new, tests in MUTATIONS:
  if only and name.split()[0] not in only: continue
  path = os.path.join(ROOT, f)
  src = open(path).read()
  if src.count(old) != 1:
    results.append((name, "NOT APPLIED (pattern count %d)" % src.count(old), "")); continue
  shutil.copy(path, path + ".bak")
  open(path, "w").write(src.replace(old, new))
  try:
    r = subprocess.run(["npx", "vitest", "run", *tests], cwd=os.path.join(ROOT, "apps/authority"), capture_output=True, text=True, timeout=900)
    out = r.stdout + r.stderr
    failed = [l.strip() for l in out.splitlines() if l.strip().startswith("×") or l.strip().startswith("FAIL ")]
    summary = [l.strip() for l in out.splitlines() if l.strip().startswith("Tests ")]
    results.append((name, "KILLED" if r.returncode != 0 else "SURVIVED", (summary[-1] if summary else "") + "\n      " + "\n      ".join(sorted(set(x for x in failed if x.startswith("×")))[:6])))
  finally:
    shutil.move(path + ".bak", path)
for n, s, d in results: print(f"{s:9} {n}\n      {d}")
