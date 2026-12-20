#!/usr/bin/env python3
"""Recovery UX review: a summary of what zz-review-recovery-ux.spec.ts recorded (REVIEW_OBS, JSON lines).
Usage: observations-summary.py <probe-observations.jsonl>"""
import collections, json, sys
rows = [json.loads(l) for l in open(sys.argv[1], encoding="utf-8")]
proj = lambda o: "1.0" if o["project"].endswith("1.0") else "0.9.1"
print(f"{len(rows)} observations\n")
print("P1 Finish restoring (per fault: A2UI version, design system; focus; rows; ms from the first change to the alert; focus events as ms:event:element)")
for o in rows:
    if o["p"] == "P1":
        s = o["state"]
        fe = [e.split(":")[0] + ":" + e.split(":")[1] + ":" + ("finish" if "restore-finish" in e else "restore-a-copy" if "import-project" in e else e.split(":")[2]) for e in o["focusEvents"]]
        print(f"  {o['fault']:32} {proj(o):6} {o['ref']:7} focus={'finish' if 'restore-finish' in s['focus'] else s['focus']:15} rows={s['rows']} card={s['card']} alert@{o['msFromFirstEvent']['alert']}ms {fe}")
print("\nP1, the project listed by the exception, opened from its card: did What arrived open by itself (count)?")
print("  ", collections.Counter(o["whatArrivedOpenedByItself"] for o in rows if o["p"] == "P1-listed-opens"))
print("\nP2 Remove what was copied (per fault: focus; rows; keys of the restore left of those before)")
for o in rows:
    if o["p"] == "P2":
        s = o["state"]
        print(f"  {o['fault']:32} {proj(o):6} {o['ref']:7} focus={'remove' if 'restore-remove' in s['focus'] else s['focus']:15} rows={s['rows']} keys {o['keysOfTheRestoreLeft']} of {o['keysBefore']}")
print("\nP1b, P2b, P3:", collections.Counter(o["p"] for o in rows if o["p"] in ("P1b", "P2b", "P3")))
for o in rows:
    if o["p"] == "P3": print(f"   {proj(o)} {o['ref']}: {o['tabPressesFromTheTopOfTheDocument']} Tab presses from the top of the document; the last five: {o['tabOrderTail']}")
for o in rows:
    if o["p"] == "P3-aria" and proj(o) == "0.9.1" and o["ref"] == "astryx":
        print("\nThe accessibility tree around the alert (Chromium, A2UI 0.9.1, Astryx):")
        for l in o["ariaSnapshotAroundTheAlert"]: print("   " + l)
for p, title in (("P4a", "Check again while every Web Locks request rejects"), ("P4b", "Finish restoring returns a refusal, then its sweep meets a rejecting lock"), ("P4c", "Remove what was copied removes, then its sweep meets a rejecting lock"), ("P4d", "Projects loads while every Web Locks request rejects")):
    print(f"\n{p} {title}")
    for o in rows:
        if o["p"] != p: continue
        rest = {k: v for k, v in o.items() if k not in ("project", "test", "p", "ref")}
        print(f"  {proj(o)} {o['ref']}: {json.dumps(rest, ensure_ascii=False)}")
print("\nP5 where focus was 300 ms after the busy line cleared, press after press")
tot = collections.defaultdict(collections.Counter)
for o in rows:
    if o["p"] != "P5": continue
    print(f"  {proj(o)} {o['ref']} ({o['pressesEach']} presses each): existing path {json.dumps(o['existingPathAfterAReturnedRefusal'])}; corrected path {json.dumps(o['correctedPathAfterAnException'])}; page errors {o['pageErrors']}")
    for path, key in (("existing", "existingPathAfterAReturnedRefusal"), ("corrected", "correctedPathAfterAnException")):
        for how in ("click", "enter"):
            for where, n in o[key][how]["where"].items(): tot[path][where] += n
            tot[path]["(presses in which focus left the button)"] += o[key][how]["pressesInWhichFocusLeftTheButton"]
for path in tot: print(f"  total, {path} path: {dict(tot[path])}")
