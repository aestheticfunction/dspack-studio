#!/usr/bin/env bash
# L-2 review: this review's discovery.ts mutants that the candidate's unit tests do not catch (V-06, V-07, V-09, V-18),
# each built (build-mutants.py) and run against the candidate's browser spec for L-2 and A5's whole lifecycle spec.
# (The artifact directories are named out-v06 and so on: the server accepts a plain directory name only.)
# Usage: browser-controls-discovery.sh <head worktree> <json dir> <probes dir>
set -u
H=$1; J=$2; P=$3
for m in v06 v07 v09 v18; do
  ( cd "$H" && REVIEW_OUT_DIR=out-$m REVIEW_PORT=3325 REVIEW_JSON=$J/$m.json REVIEW_RESULTS=$J/results-$m npx playwright test -c zz-review.playwright.config.ts composer-l2 composer-a5-lifecycle --trace off > "$J/$m.log" 2>&1; echo "== $m: exit $?" )
  python3 "$P/page-summary.py" "$J/$m.json" 2>&1 | grep -vE "passed  " | sed 's/^/   /'
done
echo done
