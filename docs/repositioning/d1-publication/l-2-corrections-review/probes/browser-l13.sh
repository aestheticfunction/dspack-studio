#!/usr/bin/env bash
# L-2 targeted review: the restored L13 and the unchanged L14 (e2e/composer-a5-lifecycle.spec.ts at d702f80), both A2UI
# versions, against the revision's artifact, the base's, and the four N1 controls the first review built (probes of
# 04505a9: build-mutants.py; the application code is byte-identical at e588bf1 and d702f80). With them, the first
# review's own RV-N1 probe, and A5's original spec (59ccf00's file) where the artifact is the base's.
# Usage: browser-l13.sh <worktree at d702f80 with the artifacts under apps/composer> <out dir> <json dir> <probes dir of 04505a9>
set -u
H=$1; O=$2; J=$3; P=$4
mkdir -p "$O" "$J"
run () { # label artifact-dir port grep files...
  local label=$1 dir=$2 port=$3 grep=$4; shift 4
  ( cd "$H" && REVIEW_OUT_DIR=$dir REVIEW_OBS=$J/$label-rv-n1-obs.txt REVIEW_PORT=$port REVIEW_EXTRA=zz-review-n1.spec.ts,zz-review-a5-lifecycle-original.spec.ts REVIEW_JSON=$J/$label.json REVIEW_RESULTS=$J/results-$label \
      npx playwright test -c zz-review.playwright.config.ts "$@" -g "$grep" --trace off > "$J/$label.log" 2>&1; echo "== $label ($dir): exit $?" )
  python3 "$P/page-summary.py" "$J/$label.json" 2>&1 | sed 's/^/   /'
}
echo "worktree at $(cd "$H" && git rev-parse HEAD); lifecycle spec blob $(cd "$H" && git hash-object e2e/composer-a5-lifecycle.spec.ts)"
run rev          out-rev               3331 "RV-N1|L13|L14" zz-review-n1 composer-a5-lifecycle
run base         out-experimental-base 3332 "RV-N1|L13|L14" zz-review-n1 composer-a5-lifecycle zz-review-a5-lifecycle-original
run nc-n1b       out-nc-n1b            3333 "RV-N1|L13|L14" zz-review-n1 composer-a5-lifecycle
run nc-n1a       out-nc-n1a            3334 "RV-N1|L13|L14" zz-review-n1 composer-a5-lifecycle
run base-nc-n1b  out-base-nc-n1b       3335 "RV-N1|L13|L14" zz-review-n1 composer-a5-lifecycle zz-review-a5-lifecycle-original
run base-nc-n1a  out-base-nc-n1a       3336 "L13|L14" composer-a5-lifecycle zz-review-a5-lifecycle-original
echo done
