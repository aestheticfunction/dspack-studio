import subprocess, sys, shutil, os, re
os.chdir(sys.argv[1])
EXEC="src/execution.ts"; REG="src/confirmation-contracts.ts"; CONF="src/confirmation.ts"
CT="test/s2b-contract.test.ts test/s2b-contract-registry.test.ts test/s2b-contract-core.test.ts"
M = [
 ("ZA issuance line off (acceptance kept)", EXEC, "    if (instance.actions.some((x) => x.consequential)) {\n      contract = contractFor(contractQuery);", "    if (contractFor(contractQuery)) {\n      contract = contractFor(contractQuery);", CT, True),
 ("ZB acceptance line off (issuance kept)", EXEC, '    if (!contract || contract.action.name !== judged.action.name) return refuse(new Refusal("ineligible", [], 0, { reason: "contract" }));\n', "", CT, True),
 ("ZC both off: matched by task and composition alone", REG, " && x.composition === q.composition && x.version === q.version && x.definitionSha256 === q.definitionSha256);", " && x.composition === q.composition);", CT, True),
 ("ZD no rebuild from the server's values (C-8)", EXEC, "      ({ instance, envelope, catalogId } = await emit({ data: { ...context, ...structuredClone(c.snapshot.data) }, state: contract.state }));\n", "      void context;\n", "test/", True),
 ("ZE the canonical form does not bind the contract", CONF, "    contract: contractIdentity(contract),\n", "", CT + " test/s2b-confirmation.test.ts", False),
 ("ZF parameters allowed on a confirmation", EXEC, '      if (b.parameters && Object.keys(b.parameters).length > 0) throw new Refusal("ineligible", [{ field: "parameters", code: "unexpected" }], 0, { reason: "contract" });\n', "", CT, False),
 ("ZG rebuilt instance not re-matched to the contract", EXEC, '      if (contractFor({ ...contractQuery, state: instance.state }) !== contract) throw new Refusal("ineligible", [{ field: "reference", code: "unknown" }], 0, { reason: "contract" });\n', "", CT, False),
 ("ZH hash compared case-insensitively against any entry of the composition", REG, "x.definitionSha256 === q.definitionSha256", "x.definitionSha256.length === q.definitionSha256.length", CT, False),
 ("ZI the agent's material data not compared with the snapshot", EXEC, '      if (Object.entries(c.snapshot.data).some(([k, v]) => canonical(b.data?.[k]) !== canonical(v))) throw new Refusal("ineligible", [{ field: "data", code: "mismatch" }], 0, { reason: "confirmation" });\n', "", CT + " test/s2b-confirmation.test.ts", True),
]
only = sys.argv[2:]
for name, f, old, new, tests, lines in M:
    if only and name.split()[0] not in only: continue
    src = open(f).read()
    if src.count(old) != 1:
        print((name, f"NOT APPLIED ({src.count(old)} matches)"), flush=True); continue
    shutil.copy(f, f + ".orig")
    try:
        open(f, "w").write(src.replace(old, new))
        r = subprocess.run(f"npx vitest run {tests} 2>&1 | tail -600", shell=True, capture_output=True, text=True, timeout=1500)
        t = re.sub(r"\x1b\[[0-9;]*m", "", r.stdout)
        failed = re.findall(r"×\s+(.*)", t)
        summary = re.findall(r"Tests\s+(.*)", t)
        print((name, "KILLED" if "failed" in " ".join(summary) else "SURVIVED", summary[-1] if summary else t[-300:], [x[:120] for x in failed[:3]]), flush=True)
        if lines:
            r = subprocess.run(f"TAG={name.split()[0]} npx vitest run review4/r3-lines.probe.test.ts 2>&1 | grep -E '^R3|Tests '", shell=True, capture_output=True, text=True, timeout=900)
            print(re.sub(r"\x1b\[[0-9;]*m", "", r.stdout).replace('\\"', '"'), flush=True)
    finally:
        shutil.move(f + ".orig", f)
