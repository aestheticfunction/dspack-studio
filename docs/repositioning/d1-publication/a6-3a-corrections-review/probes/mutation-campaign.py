#!/usr/bin/env python3
"""A6.3a final acceptance review: single-change mutants of the corrected source (217464f), each run against
(A) the implementer's unit suites and (B) this review's probes, each file restored from git and verified by SHA-256."""
import hashlib, json, os, subprocess, sys, time
ROOT = '/tmp/claude-0/s/592674766503/scratchpad/mut'
W = 'apps/composer/experimental/workspace/'
OUT = '/tmp/claude-0/s/592674766503/scratchpad/out/mutation'
A = ['a6-3a-promotion-safety', 'a6-3a-corrections', 'a6-3a-r1', 'a6-3a-r1-await', 'promotion', 'new-composition', 'conversion', 'conversion-corrections', 'project-agents']
B = ['zz-accept-writers', 'zz-review-b-writers']
FILES = [f'experimental/workspace/{n}.test.ts' for n in A + B]

def rep(old, new): return lambda s: (s.replace(old, new), s.count(old))
def move_new_composition(s):
    chk = "  const stale = staleDrafts(loaded, draftsToStore(loaded, drafts), store);\n  if (stale) return { ok: false, reason: `${stale}. No composition was made` };\n"
    anchor = "  const v = await validated(definition, loaded.binding);\n  if (!v.ok) return { ok: false, reason: v.issues[0]! };\n"
    n = s.count(chk) * s.count(anchor)
    early = "  const staleEarly = staleDrafts(loaded, draftsToStore(loaded, loaded.stored.drafts), store);\n  if (staleEarly) return { ok: false, reason: `${staleEarly}. No composition was made` };\n"
    return s.replace(chk, "").replace(anchor, early + anchor), n
def move_conversion_before_await(s):
    chk = "  const stale = staleDrafts(loaded, draftsToStore(loaded, drafts), store);\n  if (stale) return { ok: false, reason: `the draft was not made: ${stale}` };\n"
    anchor = "  const v = await validated(definition, loaded.binding);\n  if (!v.ok) return { ok: false, reason: v.issues[0] ?? \"the loader refused it\" };\n"
    n = s.count(chk) * s.count(anchor)
    early = "  const staleEarly = staleDrafts(loaded, draftsToStore(loaded, loaded.stored.drafts), store);\n  if (staleEarly) return { ok: false, reason: `the draft was not made: ${staleEarly}` };\n"
    return s.replace(chk, "").replace(anchor, early + anchor), n
def move_conversion_after_write(s):
    chk = "  const stale = staleDrafts(loaded, draftsToStore(loaded, drafts), store);\n  if (stale) return { ok: false, reason: `the draft was not made: ${stale}` };\n"
    anchor = "  if (!recorded.ok) return { ok: false, reason: `the draft was not made: ${recorded.reason}` };\n"
    n = s.count(chk) * s.count(anchor)
    return s.replace(chk, "").replace(anchor, anchor + chk), n

M = [
 ('M01', 'L-4/R-1', 'the shared stale check never refuses', 'authoring.ts', rep("    if (!theirs || !samePromotion(mine, theirs)) return outOfDate(loaded);", "    if (false as boolean) return outOfDate(loaded);")),
 ('M02', 'L-4/R-1', 'the shared check misses an entry that left the record', 'authoring.ts', rep("if (!theirs || !samePromotion(mine, theirs)) return outOfDate(loaded);", "if (theirs && !samePromotion(mine, theirs)) return outOfDate(loaded);")),
 ('M03', 'L-4/R-1', 'the shared check misses an entry recorded differently', 'authoring.ts', rep("if (!theirs || !samePromotion(mine, theirs)) return outOfDate(loaded);", "if (!theirs) return outOfDate(loaded);")),
 ('M04', 'L-4', 'editDraft: check not acted on', 'authoring.ts', rep("  if (stale) return { ok: false, reason: `${stale}. This change was not saved` };", "  void stale;")),
 ('M05', 'L-4', 'createDraft: check not acted on', 'authoring.ts', rep("  if (stale) return { ok: false, reason: `${stale}. No draft was made` };", "  void stale;")),
 ('M06', 'L-4', 'approveVersion: check not acted on', 'authoring.ts', rep("  if (stale) return { ok: false, reason: stale };", "  void stale;")),
 ('M07', 'L-4', 'approveVersion: only the approved draft checked, not the others it stores', 'authoring.ts', rep("staleDrafts(loaded, [draft, ...draftsToStore(loaded, drafts)], store)", "staleDrafts(loaded, [draft], store)")),
 ('M08', 'L-4', 'approveVersion: the approved draft itself not checked', 'authoring.ts', rep("staleDrafts(loaded, [draft, ...draftsToStore(loaded, drafts)], store)", "staleDrafts(loaded, draftsToStore(loaded, drafts), store)")),
 ('M09', 'R-1', 'New composition: check not acted on', 'new-composition.ts', rep("  if (stale) return { ok: false, reason: `${stale}. No composition was made` };", "  void stale;")),
 ('M10', 'R-1', 'Convert a screen: check not acted on', 'conversion.ts', rep("  if (stale) return { ok: false, reason: `the draft was not made: ${stale}` };", "  void stale;")),
 ('M11', 'R-1', 'New composition: check moved before its await', 'new-composition.ts', move_new_composition),
 ('M12', 'R-1', 'Convert a screen: check moved before its await', 'conversion.ts', move_conversion_before_await),
 ('M13', 'R-1', 'Convert a screen: check moved after the conversions write', 'conversion.ts', move_conversion_after_write),
 ('M14', 'F-1', 'writers start from the stored list only (held entries dropped)', 'authoring.ts', rep("{ ok: true, promotions: r.promotions, stored };", "{ ok: true, promotions: stored, stored };")),
 ('M15', 'F-1', 'reconciliation drops entries the record added', 'runtime.ts', rep("return { promotions: [...held, ...stored.filter((p) => !mine.has(p.composition))], conflicts };", "return { promotions: [...held], conflicts };")),
 ('M16', 'F-1', 'conflicts never detected', 'runtime.ts', rep("  const conflicts = held.filter((h) => stored.some((s) => s.composition === h.composition && !samePromotion(h, s))).map((h) => h.composition);", "  const conflicts: string[] = [];")),
 ('M17', 'F-1', 'the gate ignores a conflict', 'runtime.ts', rep("  if (state.conflicts.includes(definition.id)) return [conflictingPromotions(loaded)];\n", "")),
 ('M18', 'F-1', 'writers do not refuse on a conflict', 'authoring.ts', rep("return r.conflicts.length > 0 ? { ok: false, kind: \"stale\" } :", "return (false as boolean) ? { ok: false, kind: \"stale\" } :")),
 ('M19', 'F-1', 'discard: no write-back of held entries', 'authoring.ts', rep("  if (known.ok && known.stored && known.promotions.some(", "  if ((false as boolean) && known.ok && known.stored && known.promotions.some(")),
 ('M20', 'F-1', 'discard: a failed write-back is ignored', 'authoring.ts', rep("    if (!w.ok) return { ok: false, reason: `the draft was not discarded: its block information could not be saved on this device (${w.reason})` };\n", "")),
 ('M21', 'F-1 (C8)', 'discard: provenance removed while a definition is stored', 'authoring.ts', rep("    else if (known.promotions.some((p) => p.composition === id) && !storedDefinitionOf(id, store)) {", "    else if (known.promotions.some((p) => p.composition === id)) {")),
 ('M22', 'D7 (NC11)', 'discard: provenance removed although the draft removal was not stored', 'authoring.ts', rep("  if (gone && written.ok) {", "  if (gone) {")),
 ('M23', 'NC11+C8', 'both discard guards removed', 'authoring.ts', lambda s: (s.replace("  if (gone && written.ok) {", "  if (gone) {").replace("    else if (known.promotions.some((p) => p.composition === id) && !storedDefinitionOf(id, store)) {", "    else if (known.promotions.some((p) => p.composition === id)) {"), s.count("  if (gone && written.ok) {") * s.count("    else if (known.promotions.some((p) => p.composition === id) && !storedDefinitionOf(id, store)) {"))),
 ('M24', 'F-1', "promote: a stored composition's differing entry is overwritten", 'authoring.ts', rep("  if (existing && !samePromotion(existing, promotion) && storedDefinitionOf(composition.id, store)) return { ok: false, reason: `${outOfDate(loaded)}. Nothing was made` };\n", "")),
 ('M25', 'F-5', 'only a present store refuses a failed provenance write', 'authoring.ts', rep("if (!recorded.ok && (store || loaded.source))", "if (!recorded.ok && store)")),
 ('M26', 'L-5', 'the send gate takes any packaged origin for packaged', 'runtime.ts', rep("  const packaged = originOf(loaded, key) === \"packaged\" && loaded.packaged.some((c) => versionKey(c.id, c.version) === key && JSON.stringify(c) === text);", "  const packaged = originOf(loaded, key) === \"packaged\";")),
 ('M27', 'L-5', 'the send gate does not compare content', 'runtime.ts', rep(" && JSON.stringify(c) === text);", ");")),
 ('M28', 'M8', "originOf: the own-project rule removed", 'runtime.ts', rep("  if (ownProject(loaded)) return \"device\";\n", "")),
 ('M29', 'D6', 'unknown state fails open in the gate', 'runtime.ts', rep("  if (!state.known) return originOf(loaded, versionKey(definition.id, definition.version)) === \"packaged\" ? [] : [unreadablePromotions(loaded)];", "  if (!state.known) return [];")),
 ('M30', 'D6', "approveVersion: the late gate removed", 'authoring.ts', rep("  if (late.length > 0) return { ok: false, reason: late[0]!.replace(/\\.$/, \"\").replace(/^./, (c) => c.toLowerCase()) };\n", "")),
 ('M31', 'D7', 'writers treat an unreadable record as readable', 'authoring.ts', rep("  if (now.status !== \"ok\" && now.status !== \"missing\") return { ok: false, kind: \"unknown\" };\n", "")),
 ('M32', 'F-6', 'Agents: the block hint follows the unknown-state reason again', 'project-agents.ts', rep("      if (/block information/.test(reason.text)) return { place: null, words: \"Nothing in this composition changes this. Reload the page to read this project’s block information again.\" };\n", "")),
 ('M33', 'F-1', 'samePromotion ignores the Build source', 'runtime.ts', rep(" && a.source?.surface === b.source?.surface && a.source?.expansionDigest === b.source?.expansionDigest;", ";")),
]

def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()
def run():
    out = os.path.join(OUT, 'last.json')
    if os.path.exists(out): os.remove(out)
    p = subprocess.run(['npx', 'vitest', 'run', *FILES, '--reporter=json', f'--outputFile={out}'], cwd=os.path.join(ROOT, 'apps/composer'), capture_output=True, text=True)
    res = {}
    try: data = json.load(open(out))
    except Exception as e: return {'error': f'{e}; {p.stderr[-400:]}'}
    for tf in data['testResults']:
        name = os.path.basename(tf['name']).replace('.test.ts', '')
        fails = [a for a in tf['assertionResults'] if a['status'] == 'failed']
        res[name] = {'total': len(tf['assertionResults']), 'failed': len(fails), 'suiteError': (tf.get('message') or '')[:200] if not tf['assertionResults'] else '',
                     'kinds': sorted({('assertion' if 'AssertionError' in (m or '') or 'expected' in (m or '') else 'thrown') for a in fails for m in a.get('failureMessages', [''])[:1]}),
                     'names': [a['fullName'][:150] for a in fails][:60]}
    return res

only = set(sys.argv[1:])
results = json.load(open(os.path.join(OUT, 'campaign.json'))) if os.path.exists(os.path.join(OUT, 'campaign.json')) else {}
if not only or 'BASE' in only:
    results['BASE'] = {'what': 'unmutated head', 'result': run()}
for mid, risk, what, fname, fn in M:
    if only and mid not in only: continue
    path = os.path.join(ROOT, W, fname)
    before = sha(path); src = open(path, encoding='utf-8').read()
    mutated, n = fn(src)
    if n != 1 or mutated == src:
        results[mid] = {'risk': risk, 'what': what, 'file': fname, 'applied': False, 'matches': n}; print(mid, 'NOT APPLIED', n, flush=True); continue
    open(path, 'w', encoding='utf-8').write(mutated)
    t = time.time()
    try: r = run()
    finally:
        subprocess.run(['git', 'checkout', '217464f', '--', W + fname], cwd=ROOT, check=True)
    restored = sha(path) == before
    results[mid] = {'risk': risk, 'what': what, 'file': fname, 'applied': True, 'restored': restored, 'seconds': round(time.time() - t), 'result': r}
    a = sum(r.get(n, {}).get('failed', 0) for n in A) if 'error' not in r else -1
    b = sum(r.get(n, {}).get('failed', 0) for n in B) if 'error' not in r else -1
    print(mid, risk, '| implementer suites failed:', a, '| review probes failed:', b, '| restored:', restored, flush=True)
    json.dump(results, open(os.path.join(OUT, 'campaign.json'), 'w'), indent=1, ensure_ascii=False)
json.dump(results, open(os.path.join(OUT, 'campaign.json'), 'w'), indent=1, ensure_ascii=False)
