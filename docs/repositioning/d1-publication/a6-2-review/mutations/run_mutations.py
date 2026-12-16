#!/usr/bin/env python3
"""
A6.2 independent review: a bounded set of scratch mutations.

Each mutation is one textual replacement in one of the seven modules, applied to a SCRATCH worktree of the candidate
(never the candidate branch, never the review's reading worktree), run against (a) the candidate's own eight test
files and (b) the reviewer's probes, then reverted with `git checkout`. The worktree is verified clean at the end.

Usage: run_mutations.py <scratch worktree> <review folder> <output file>
"""
import json, os, re, subprocess, sys

WT, REVIEW, OUT = sys.argv[1:4]
DIR = f"{WT}/apps/composer/experimental/portability"
ANSI = re.compile(r"\x1b\[[0-9;]*m")

# (id, area from the brief, file, find, replace, what it breaks)
MUTATIONS = [
    ("M1a", "item-hash coverage", "hash.ts",
     "finalized: item.finalized, promotedFrom", "finalized: [], promotedFrom",
     "the item hash no longer covers `finalized`"),
    ("M1b", "item-hash coverage", "hash.ts",
     "promotedFrom: item.promotedFrom ?? null,", "promotedFrom: null,",
     "the item hash no longer covers promotion provenance"),
    ("M1c", "item-hash coverage", "hash.ts",
     "convertedFrom: item.convertedFrom ?? null }", "convertedFrom: null }",
     "the item hash no longer covers conversion provenance"),
    ("M1d", "item-hash coverage", "hash.ts",
     ".map((v) => ({ version: v.definition.version, contentHash: v.contentHash }));", ".map((v) => ({ version: v.definition.version, contentHash: \"\" }));",
     "the item hash no longer covers the content hashes"),
    ("M1e", "non-finite numbers", "hash.ts",
     "if (!representable(value)) throw new NotRepresentable();", "",
     "a non-finite number is serialized (as null) instead of refused"),
    ("M2a", "finalization handling", "validate.ts",
     "const isFinal = finalized.includes(version);", "const isFinal = false;",
     "every version is read as a draft"),
    ("M2b", "finalization handling", "plan.ts",
     "(v.finalized ? records.versions : records.drafts).push(v.definition);", "records.drafts.push(v.definition);",
     "finalized versions are planned into the drafts record"),
    ("M2c", "finalization handling", "validate.ts",
     "if (drafts.length > 1) return refuse(\"more-than-one-draft\", named);", "",
     "two drafts of one composition are accepted"),
    ("M3a", "duplicate item winner selection", "validate.ts",
     "if (id && count.get(id)! > 1) {", "if (id && count.get(id)! > 1 && valid.some((v) => v.composition === id)) {",
     "the first of duplicate items wins instead of all being refused"),
    ("M3b", "duplicate item winner selection", "validate.ts",
     "if (id && count.get(id)! > 1) {", "if (id && count.get(id)! > 2) {",
     "a pair of duplicates is not refused (both are planned)"),
    ("M4a", "dropped unopenable definitions", "plan.ts",
     "(v.finalized ? records.versions : records.drafts).push(v.definition);", "if (opens) (v.finalized ? records.versions : records.drafts).push(v.definition);",
     "a version that does not open here is left out of the planned records"),
    ("M4b", "dropped unopenable definitions", "plan.ts",
     "identity: opens ? (await compositionPins(v.definition)).compositionSha256 : null, opens });", "identity: (await compositionPins(v.definition)).compositionSha256, opens });",
     "an unopenable version is given a runtime identity"),
    ("M5a", "conflicting definition selection", "save.ts",
     "if (!conflicted.has(key)) stops.push({ code: \"conflicting-definitions\", composition: d.id, version: d.version });", "",
     "differing definitions under one key: the first is silently kept"),
    ("M5b", "conflicting definition selection", "save.ts",
     "if (!prior) return void kept.set(key, { definition: d, travelling: t, text, finalized: record === \"versions\" });", "if (!prior || prior.text !== text) return void kept.set(key, { definition: d, travelling: t, text, finalized: record === \"versions\" });",
     "differing definitions under one key: the last is silently kept"),
    ("M6a", "malformed promotion entry acceptance", "validate.ts",
     "if (!p) return refuse(\"promotion-malformed\", named);\n    if (p.reference !== label) return refuse(\"promotion-other-system\", named);\n    promotedFrom = p;",
     "if (p && p.reference === label) promotedFrom = p;",
     "a malformed promotion entry is dropped and the composition accepted without it"),
    ("M6b", "malformed promotion entry acceptance", "validate.ts",
     "if (typeof v.block !== \"string\" || !versionNumber(v.version) || typeof v.reference !== \"string\") return null;", "if (typeof v.block !== \"string\" || typeof v.version !== \"number\" || typeof v.reference !== \"string\") return null;",
     "an unsafe or fractional promotion version is accepted"),
    ("M6c", "malformed promotion entry acceptance", "save.ts",
     "if (!versionNumber(p.version) || p.reference !== label) {", "if (false) {",
     "the saver writes a promotion entry the format cannot hold"),
    ("M7a", "forbidden record reads", "save.ts",
     "const conversions = read(\"conversions\");", "const conversions = read(\"conversions\");\n  read(\"approvals\" as never);",
     "the saver reads a fifth record (approvals)"),
    ("M7b", "forbidden record reads", "save.ts",
     "finalized: list.filter((k) => k.finalized).map((k) => k.definition.version),\n    };", "finalized: list.filter((k) => k.finalized).map((k) => k.definition.version),\n    };\n    void (versions.value as DeviceVersions).retired;\n    if ((versions.value as DeviceVersions).retired.length > 0) (section_leak as string[]).push(...(versions.value as DeviceVersions).retired);",
     "the saver copies retired packaged-draft state out of the versions record (into a module-level list returned as a note)"),
    ("M7c", "forbidden record reads", "save.ts",
     "converted.set(c.composition, {\n        screen:", "converted.set(c.composition, {\n        project: c.project,\n        screen:",
     "the saver writes the device's project id into conversion provenance"),
    ("M8a", "silent optional metadata loss", "save.ts",
     "if (!conversionsRead) qualifications.push({ code: \"conversions-not-included\", status: conversions.status as UnreadableStatus });", "",
     "unreadable conversions are left out without a qualification"),
    ("M8b", "silent optional metadata loss", "save.ts",
     "if (history.incomplete) qualifications.push({ code: \"history-incomplete\" });", "",
     "incomplete history is written without a qualification"),
    ("M8c", "silent optional metadata loss", "save.ts",
     "...(history.incomplete ? { previousBasesIncomplete: true as const } : {}),", "",
     "the incompleteness flag is not written"),
    ("M8d", "unreadable authored content", "save.ts",
     "if (unreadable(promotions.status)) stops.push({ code: \"promotions-unreadable\", status: promotions.status });", "",
     "an unreadable promotions record no longer stops the save"),
    ("M9a", "release-history truncation", "history.ts",
     "return { previousBases: [distinct[0]!, ...distinct.slice(distinct.length - (HISTORY_LIMIT - 1))], incomplete: true };", "return { previousBases: distinct.slice(distinct.length - HISTORY_LIMIT), incomplete: true };",
     "truncation keeps the latest eight and loses the earliest recorded digest"),
    ("M9b", "release-history truncation", "history.ts",
     "return { previousBases: [distinct[0]!, ...distinct.slice(distinct.length - (HISTORY_LIMIT - 1))], incomplete: true };", "return { previousBases: [distinct[0]!, ...distinct.slice(distinct.length - (HISTORY_LIMIT - 1))], incomplete: restored.incomplete };",
     "truncation does not set the flag"),
    ("M9c", "release-history truncation", "history.ts",
     "const distinct = [...new Set(listed)];", "const distinct = listed;",
     "repeats are not collapsed"),
    ("M10a", "planner side effects", "plan.ts",
     "const raw: unknown = JSON.parse(text);", "const raw: unknown = JSON.parse(text);\n  (globalThis as { localStorage?: { setItem(k: string, v: string): void } }).localStorage?.setItem(\"composer.restore.journal\", \"begun\");",
     "the planner writes to localStorage"),
    ("M10b", "planner side effects", "plan.ts",
     "const project = { name: parsed.name,", "const project = { id: globalThis.crypto.randomUUID(), name: parsed.name,",
     "the planner mints a project id"),
    ("M10c", "planner side effects", "plan.ts",
     "report: { state: \"planned\", section: \"accepted\", release, compositions, refused: checked.refused } };", "report: { state: \"restored\" as \"planned\", section: \"accepted\", release, compositions, refused: checked.refused } };",
     "the report's state says restored"),
    ("M10d", "planner side effects", "env.ts",
     "opens: async (definition: CompositionDefinition, reference: ReferenceId) => (await definitionIssues(definition, bindingOf(reference))).length === 0,",
     "opens: async (definition: CompositionDefinition, reference: ReferenceId) => (void (globalThis as { localStorage?: { getItem(k: string): unknown } }).localStorage?.getItem(\"composer.experimental.workspace.approvals\"), (await definitionIssues(definition, bindingOf(reference))).length === 0),",
     "the default receiving environment reads the approvals record from localStorage"),
]
# M7b needs a module-level sink and a way out of the function; it is expressed as two replacements.
EXTRA = {
    "M7b": [("save.ts", "const unreadable = (status: string)", "const section_leak: string[] = [];\nconst unreadable = (status: string)"),
            ("save.ts", "    qualifications,\n    notes,\n    counts:", "    qualifications,\n    notes: [...notes, ...section_leak.map((r) => ({ code: \"identical-duplicate\" as const, record: \"versions\" as const, composition: r, version: 0 }))],\n    counts:")],
}


def sh(cmd, cwd, env=None):
    p = subprocess.run(cmd, cwd=cwd, shell=True, capture_output=True, text=True, env={**os.environ, **(env or {})})
    return p.returncode, ANSI.sub("", p.stdout + p.stderr)


def failed_tests(output):
    return sorted(set(re.sub(r" \d+ms$", "", l.strip()[2:]) for l in output.splitlines() if l.strip().startswith("× ")))


def apply(file, find, replace):
    path = f"{DIR}/{file}"
    text = open(path).read()
    if text.count(find) != 1:
        raise SystemExit(f"mutation target not found exactly once in {file}: {find[:60]!r} ({text.count(find)})")
    open(path, "w").write(text.replace(find, replace))


def run_official():
    return sh("npx vitest run experimental/portability --reporter=verbose", f"{WT}/apps/composer")


def run_probes():
    probes = f"{WT}/apps/composer/review-probes"
    sh(f"rm -rf {probes} && mkdir -p {probes} && cp {REVIEW}/probes/*.ts {probes}/", WT)
    out_dir = f"{os.path.dirname(OUT)}/.probe-scratch"
    code, out = sh("npx vitest run review-probes --reporter=verbose", f"{WT}/apps/composer", {"REVIEW_OUT": out_dir, "REVIEW_INTEGRITY": f"{REVIEW}/integrity", "REVIEW_F2OLD": os.environ["REVIEW_F2OLD"]})
    sh(f"rm -rf {probes} {out_dir}", WT)
    return code, out


lines = []
code, out = sh("git status --porcelain", WT)
assert out.strip() == "", f"scratch worktree not clean before: {out}"
head = sh("git rev-parse HEAD", WT)[1].strip()
lines.append(f"# scratch mutations against {head} (a scratch worktree; the candidate branch is not touched)")
c0, o0 = run_official()
c1, o1 = run_probes()
lines.append(f"baseline, unmutated: candidate's eight files exit {c0} ({len(failed_tests(o0))} failed); reviewer's probes exit {c1} ({len(failed_tests(o1))} failed)")
assert c0 == 0 and c1 == 0, "baseline must pass"
results = []
for mid, area, file, find, replace, what in MUTATIONS:
    apply(file, find, replace)
    for f, a, b in EXTRA.get(mid, []):
        apply(f, a, b)
    co, oo = run_official()
    cp, op = run_probes()
    sh("git checkout -- apps/composer/experimental/portability", WT)
    fo, fp = failed_tests(oo), failed_tests(op)
    compile_error = "Transform failed" in oo or "SyntaxError" in oo
    results.append(dict(id=mid, area=area, file=file, what=what, official_killed=co != 0, official_failed=len(fo), probes_killed=cp != 0, probes_failed=len(fp), official_first=fo[:3], probes_first=fp[:3], compile_error=compile_error))
    lines.append("")
    lines.append(f"{mid} [{area}] {file}: {what}")
    lines.append(f"  candidate's tests: {'KILLED' if co != 0 else 'SURVIVED'} ({len(fo)} tests failed{'; did not compile' if compile_error else ''})")
    for t in fo[:3]:
        lines.append(f"    × {t[:230]}")
    lines.append(f"  reviewer's probes: {'KILLED' if cp != 0 else 'SURVIVED'} ({len(fp)} probes failed)")
    for t in fp[:3]:
        lines.append(f"    × {t[:230]}")
code, out = sh("git status --porcelain", WT)
lines.append("")
lines.append(f"scratch worktree after every mutation was reverted: {'clean' if out.strip() == '' else 'NOT CLEAN: ' + out}")
c2, o2 = run_official()
lines.append(f"candidate's eight files, unmutated, after the run: exit {c2}")
killed = sum(1 for r in results if r["official_killed"])
lines.append(f"## {len(results)} mutations; candidate's own tests killed {killed}, survived {len(results) - killed}; reviewer's probes killed {sum(1 for r in results if r['probes_killed'])}")
open(OUT, "w").write("\n".join(lines) + "\n")
json.dump(results, open(OUT.replace(".txt", ".json"), "w"), indent=1)
print("\n".join(lines[-4:]))
