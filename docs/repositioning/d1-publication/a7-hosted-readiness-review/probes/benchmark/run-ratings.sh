#!/bin/bash
# The ratings' rules, tried from the command line on a synthetic stage. Usage: run-ratings.sh <worktree> <root holding stage-b> <ratings dir>
WT=$1; ROOT=$2; R=$3; cd "$WT/packages/block-bench"
cli() { node --import tsx live/benchmark/cli.ts --stage b --out "$ROOT" "$@" 2>&1; }
try() { echo; echo "### $1"; shift; echo "\$ benchmark --stage b $*" | sed "s#$R/##; s#$ROOT#<root>#"; cli "$@" | grep -v '^|' | head -${LINES_MAX:-6} | cut -c1-260; echo "exit ${PIPESTATUS[0]}"; echo "kept ratings file exists: $([ -f "$ROOT/stage-b/usefulness-ratings.json" ] && echo yes || echo no)"; }
echo "### before any rating: does SUMMARY.md or summary.json carry a code, or a usefulness figure?"
cli --summary > /dev/null; grep -c '"useful"' "$ROOT/stage-b/summary.json"; grep -ci 'fits"; "Partly' "$ROOT/stage-b/SUMMARY.md"; grep -o "needs the owner's rating" "$ROOT/stage-b/SUMMARY.md" | sort | uniq -c
try "the sheet a second time" --sheet
for f in one-missing other-sheet extra-code r3-no-applies r3-not-applicable-but-rated s4-no-honest answers-unasked partly-without-why unknown-rating; do try "refused? $f" --ratings "$R/$f.json"; done
echo; echo "### do the refusals above name an arm, a model or a build anywhere?"; for f in one-missing other-sheet extra-code r3-no-applies r3-not-applicable-but-rated s4-no-honest answers-unasked partly-without-why unknown-rating; do cli --ratings "$R/$f.json"; done | grep -cE 'H[0-2]\b|haiku|sonnet|claude|/[0-9]/'
LINES_MAX=3 try "a complete set" --ratings "$R/complete.json"
echo "acceptedAt: $(grep -o '"acceptedAt": "[^"]*"' "$ROOT/stage-b/usefulness-ratings.json")"; grep -c '"useful"' "$ROOT/stage-b/summary.json"; grep -E 'Fits|Left out|S4 says|were kept at' "$ROOT/stage-b/SUMMARY.md" | cut -c1-260
LINES_MAX=3 try "the same set again" --ratings "$R/complete.json"
try "another set, after the arms are known" --ratings "$R/changed-afterwards.json"
try "another complete set (R3 said not to apply), after" --ratings "$R/complete-r3-not-applicable.json"
echo; echo "### the kept file removed by hand, then another set given (what the tool cannot prevent)"
mv "$ROOT/stage-b/usefulness-ratings.json" "$ROOT/stage-b/usefulness-ratings.json.removed-by-probe"
LINES_MAX=3 try "another set, the kept file having been removed" --ratings "$R/complete-r3-not-applicable.json"
grep -E 'Fits|Left out' "$ROOT/stage-b/SUMMARY.md" | cut -c1-260
