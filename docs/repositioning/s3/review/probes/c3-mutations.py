import subprocess, sys, shutil, os, re
os.chdir(sys.argv[1])
D="src/agent/discovery.ts"; M="src/agent/mcp.ts"; E="src/execution.ts"
T="test/s3-discovery.test.ts test/s3-mcp.test.ts test/s3-core.test.ts"
MU = [
 ("K1 the audience is not checked in the commit", D, "AND message_version = ? AND audience_id = ? AND revoked_seq IS NULL ORDER BY seq DESC`, p.composition, p.version, p.protocol, audienceId);", "AND message_version = ? AND revoked_seq IS NULL ORDER BY seq DESC`, p.composition, p.version, p.protocol);"),
 ("K2 a publication row is enough (its standing is not checked)", D, 'return pubs.some((pub) => this.core.publicationState(tx, pub, p.pins) === "live");', "return pubs.length > 0;"),
 ("K3 the commit trusts what preparation read", D, "    return prepared.filter((p) => {\n      const row = this.core.definitionRow(tx, p.composition, p.version);", "    if (prepared.length >= 0) return prepared;\n    return prepared.filter((p) => {\n      const row = this.core.definitionRow(tx, p.composition, p.version);"),
 ("K4 an altered hash is answered as eligible (silent substitution)", D, 'if (found.definitionSha256 !== ref.definitionSha256) throw new Refusal("altered", [{ field: "definitionSha256", code: "mismatch" }]);', ""),
 ("K5 executable without a reviewed contract", D, 'const executable = ready && confirmation === "reviewed";', "const executable = ready;"),
 ("K6 private-input and unsafe versions listed", D, "(tx, c) => this.live(tx, c.audience_id, prepared).filter((p) => !p.privateInput && !p.unsafe),", "(tx, c) => this.live(tx, c.audience_id, prepared),"),
 ("K7 the reference check needs no discover scope", D, 'const op = "discovery.reference";\n    this.gate.authenticateFirst(a, "discover", op);', 'const op = "discovery.reference";\n    this.gate.authenticateFirst(a, null, op);'),
 ("K8 the requested protocol is not matched (another A2UI version answers)", D, "const found = this.live(tx, c.audience_id, prepared).find((p) => p.protocol === b.protocolVersion && !p.unsafe);", "const found = this.live(tx, c.audience_id, prepared).find((p) => !p.unsafe);"),
 ("K9 MCP repeats the requested revision", M, 'requested: "", supported', "requested, supported"),
 ("K10 MCP completeness without the discover scope", E, 'if (via === "mcp") this.authenticateFirst(a, "discover", op);', ""),
 ("K11 MCP accepts a request whose protocol header differs from its body", M, 'if (versionHeader !== requested) return { response: rpcError(400, id, -32020, "Header mismatch"), code: "header" };', ""),
 ("K12 unknown tool arguments are named in the refusal", M, "...(checked.unknown > 0 ? { unknownFields: checked.unknown } : {}) };", "...(checked.unknown > 0 ? { unknownFields: checked.unknown, fields: Object.keys(((params as Json).arguments ?? {}) as Json).map((k) => ({ field: k, code: \"type\" as const })) } : {}) };"),
]
only = sys.argv[2:]
for name, f, old, new in MU:
    if only and name.split()[0] not in only: continue
    src = open(f).read()
    if src.count(old) != 1:
        print((name, f"NOT APPLIED ({src.count(old)} matches)"), flush=True); continue
    shutil.copy(f, f + ".orig")
    try:
        open(f, "w").write(src.replace(old, new))
        r = subprocess.run(f"npx vitest run {T} 2>&1 | tail -600", shell=True, capture_output=True, text=True, timeout=1500)
        t = re.sub(r"\x1b\[[0-9;]*m", "", r.stdout)
        failed = re.findall(r"×\s+(.*)", t)
        summary = re.findall(r"Tests\s+(.*)", t)
        print((name, "KILLED" if "failed" in " ".join(summary) else "SURVIVED", summary[-1] if summary else t[-300:], [x[:110] for x in failed[:2]]), flush=True)
    finally:
        shutil.move(f + ".orig", f)
