#!/usr/bin/env bash
# Inspector Safety acceptance review: the repository's own earlier specs (not edited by the pull request), run against
# an artifact through the wrapper configuration, both A2UI versions, and summarised by spec.
# Usage: regression-runs.sh <worktree at the head, artifacts placed> <review dir> <scratch dir> <label> <comma-separated spec files> [VAR=value ...]
set -u
WT=$1; D=$2; SCR=$3; label=$4; specs=$5; shift 5
cd "$WT"; mkdir -p "$SCR" "$D/outputs/regression"
Q=$D/outputs/regression/progress.txt
echo "$(date -u +%H:%M:%S) UTC: $label [$specs; $*]; changed by the pull request among these: $(git diff --name-only a7094c0 8124f74 -- $(echo "$specs" | tr ',' '\n' | sed 's|^|e2e/|') | tr '\n' ' ')(end)" >> "$Q"
env REVIEW_SCRATCH="$SCR/pw-$label" REVIEW_PORT=3330 REVIEW_WORKERS=2 REVIEW_ONLY="$specs" REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" "$@" npx playwright test -c zz-review.playwright.config.ts --trace off > "$SCR/$label.txt" 2>&1
code=$?
python3 - "$SCR/$label.json" > "$D/outputs/regression/$label.txt" <<'PY'
import json, sys, collections
r = json.load(open(sys.argv[1]))
by = collections.defaultdict(collections.Counter); bad = []
def walk(s, file):
    for sp in s.get("specs", []):
        for t in sp["tests"]:
            st = t["status"]  # expected, unexpected, flaky, skipped
            by[(t["projectName"], file)][st] += 1
            if st in ("unexpected", "flaky"):
                err = ""
                for res in t["results"]:
                    if res.get("error"): err = (res["error"].get("message") or "").split("\n")[0][:160]
                bad.append((t["projectName"], file, st, sp["title"][:120], err))
    for c in s.get("suites", []): walk(c, file)
for s in r["suites"]: walk(s, s["file"])
tot = collections.Counter()
print("project, spec: passed / failed / flaky / skipped")
for (p, f), c in sorted(by.items()):
    print(f"  {p:32} {f:44} {c['expected']:4} / {c['unexpected']:3} / {c['flaky']:3} / {c['skipped']:3}")
    tot.update(c)
print(f"total: passed {tot['expected']}, failed {tot['unexpected']}, flaky {tot['flaky']}, skipped {tot['skipped']}")
for b in bad: print("  NOT PASSED:", " | ".join(b))
PY
echo "   $(date -u +%H:%M:%S) UTC: $label exit $code; $(tail -1 "$D/outputs/regression/$label.txt" 2>/dev/null; grep -c 'NOT PASSED' "$D/outputs/regression/$label.txt") not passed" >> "$Q"
