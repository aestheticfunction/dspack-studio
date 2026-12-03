"""
Failing-first controls for the reviewed confirmation contracts (docs/repositioning/s2b/confirmation-contract/README.md).

Each control removes or weakens one part of the new check in the source, runs the contract's test files, and restores
the source. A control is KILLED when at least one test fails, SURVIVED otherwise. Run from apps/authority:

    python3 ../../docs/repositioning/s2b/confirmation-contract/mutations.py [ID ...]

The original source is restored after each control, also on error; never commit while a control is running.
"""
import re, shutil, subprocess, sys

ROUTES = "test/s2b-contract.test.ts"
REGISTRY = "test/s2b-contract-registry.test.ts"
CORE = "test/s2b-contract-core.test.ts"
ALL = [ROUTES, REGISTRY, CORE]
EXEC = "src/execution.ts"
REG = "src/confirmation-contracts.ts"

C = [
  ("C-1", "the new check removed at issuance: a consequential surface with no contract is issued as an ordinary one", EXEC,
   "    if (instance.actions.some((x) => x.consequential)) {\n      contract = contractFor(contractQuery);",
   "    if (contractFor(contractQuery)) {\n      contract = contractFor(contractQuery);", ALL),
  ("C-2", "the new check removed at issuance and acceptance: a definition is matched by its task and composition alone", REG,
   "  const c = registry.find((x) => x.task.id === q.task!.id && x.task.version === q.task!.version && x.composition === q.composition && x.version === q.version && x.definitionSha256 === q.definitionSha256);\n  if (!c || c.state !== q.state || c.action.name !== q.task.action) return null;\n  const declared = q.actions.filter((x) => x.consequential);\n  if (declared.length !== 1 || canonical(declared[0]) !== canonical(c.action)) return null;\n  return c;",
   "  return registry.find((x) => x.task.id === q.task!.id && x.composition === q.composition) ?? null;", ALL),
  ("C-3", "the definition's hash is not compared (its composition and version still are)", REG,
   " && x.version === q.version && x.definitionSha256 === q.definitionSha256);", " && x.version === q.version);", ALL),
  ("C-4", "the consequential action's declaration is not compared", REG,
   "  if (declared.length !== 1 || canonical(declared[0]) !== canonical(c.action)) return null;\n", "", ALL),
  ("C-5", "the state is not compared", REG,
   "  if (!c || c.state !== q.state || c.action.name !== q.task.action) return null;", "  if (!c || c.action.name !== q.task.action) return null;", ALL),
  ("C-6", "acceptance trusts the contract stored on the surface instead of finding it in the registry again", EXEC,
   "    const contract = contractFor({ task: { id: task.contract.id, version: task.contract.version, action: task.operation.action }, composition: surface.composition, version: surface.version, definitionSha256: surface.definition_sha256, actions: prepared!.definition.actions, state: surface.state_id });",
   "    const kept = tx.one<{ confirmation_json: string | null }>(`SELECT confirmation_json FROM surfaces WHERE surface_id = ?`, surface.surface_id);\n    const contract = kept?.confirmation_json ? (JSON.parse(kept.confirmation_json).contract as ConfirmationContract) : null;", ALL),
  ("C-7", "the agent may send data the contract does not name", EXEC,
   '      if (Object.keys(b.data ?? {}).some((k) => !allowed.includes(k))) throw new Refusal("ineligible", [{ field: "data", code: "unexpected" }], 0, { reason: "contract" });\n', "", ALL),
  ("C-8", "the confirmation is not rebuilt from the server's values (expected equivalent: see the README)", EXEC,
   "      ({ instance, envelope, catalogId } = await emit({ data: { ...context, ...structuredClone(c.snapshot.data) }, state: contract.state }));\n", "      void context;\n", ALL),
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
        results.append((cid, what, verdict, summary[-1] if summary else t[-400:], failed[:4]))
    finally:
        shutil.move(f + ".orig", f)
    print(results[-1], flush=True)

print()
for x in results:
    print(f"{x[0]}  {x[2]:<9} {x[1]}")
    if len(x) > 4:
        print(f"      {x[3]}")
        for name in x[4]:
            print(f"      x {name}")
