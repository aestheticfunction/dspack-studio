#!/usr/bin/env bash
# Review: the candidate's own spec (e2e/composer-journey-deletion.spec.ts at the candidate) against one artifact already
# served on loopback. Usage: pj-spec.sh <port> <tag> <out dir> [playwright args]
set -u
S=$(cd "$(dirname "$0")" && pwd); P=$1; T=$2; O=$3; shift 3; mkdir -p "$O"
cd /home/user/dspack-studio/.wt-cand
RV_ROOT=/home/user/dspack-studio/.wt-cand RV_ONLY=composer-journey-deletion.spec.ts RV_URL=http://127.0.0.1:$P RV_OUT=$O/pw RV_TAG=$T RV_WORKERS=${RV_WORKERS:-4} npx playwright test -c "$S/zz-review.playwright.config.ts" "$@" 2>&1 | grep -v 'npm notice' | sed 's/\x1b\[[0-9;]*m//g' > "$O/$T.txt"
python3 - "$O/pw/$T.json" "$T" <<'PY' | tee -a "$O/summary.txt"
import json, sys, collections
d = json.load(open(sys.argv[1])); s = d["stats"]
failed = collections.Counter()
def walk(x):
    for sp in x.get("specs", []):
        if not sp["ok"]: failed[sp["title"].split(" ")[0]] += 1
    for c in x.get("suites", []): walk(c)
for x in d["suites"]: walk(x)
print(f"{sys.argv[2]}: passed {s['expected']}, failed {s['unexpected']}, flaky {s['flaky']}, skipped {s['skipped']}; failing, by test group: " + (", ".join(f"{k}: {v}" for k, v in sorted(failed.items())) or "none"))
PY
