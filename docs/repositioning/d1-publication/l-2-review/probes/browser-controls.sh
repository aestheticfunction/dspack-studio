#!/usr/bin/env bash
# L-2 review: the browser negative controls. Each mutant's experimental artifact (build-mutants.py), served on its own
# port, against the named specs. Usage: browser-controls.sh <head worktree with the artifacts copied to apps/composer/out-<label>> <out dir> <json dir> <probes dir>
set -u
H=$1; O=$2; J=$3; P=$4
mkdir -p "$O" "$J"
run () { # label port grep files...
  local label=$1 port=$2 grep=$3; shift 3
  ( cd "$H" && REVIEW_OUT_DIR=out-$label REVIEW_OBS=$O/$label-rv-n1-obs.txt REVIEW_PORT=$port REVIEW_EXTRA=zz-review-n1.spec.ts,zz-review-a5-lifecycle-original.spec.ts REVIEW_JSON=$J/$label.json REVIEW_RESULTS=$J/results-$label \
      npx playwright test -c zz-review.playwright.config.ts "$@" -g "$grep" --trace off > "$J/$label.log" 2>&1; echo "== $label: exit $?" )
  python3 "$P/page-summary.py" "$J/$label.json" 2>&1 | sed 's/^/   /'
}
rm -f "$O"/*-rv-n1-obs.txt
run nc-n1a       3321 "RV-N1|L13|L14" zz-review-n1 composer-a5-lifecycle
run nc-n1b       3322 "RV-N1|L13|L14" zz-review-n1 composer-a5-lifecycle
run base-nc-n1b  3323 "RV-N1|L13|L14" zz-review-n1 composer-a5-lifecycle zz-review-a5-lifecycle-original
run base-nc-n1a  3324 "L13|L14" composer-a5-lifecycle zz-review-a5-lifecycle-original
for m in V-06 V-07 V-09 V-18; do run $m 3325 "." composer-l2 composer-a5-lifecycle; done
echo done
