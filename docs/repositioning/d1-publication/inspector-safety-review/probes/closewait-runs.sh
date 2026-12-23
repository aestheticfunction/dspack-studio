#!/usr/bin/env bash
# Inspector Safety acceptance review: the test-helper correction at ef61734, tried by the reviewer.
#
# Two copies of the candidate's spec as at the head are made in the worktree's e2e/ (untracked; the tracked spec is not
# touched): one unchanged ("with"), one with the two lines ef61734 added to closeSheet taken out again ("without"). The
# script checks that "without" differs from the head's spec by exactly those two lines, then runs the two tests that
# failed in CI (M3 at 360 x 640, C1 at 640 x 360) many times with each copy, in the given project.
# Usage: closewait-runs.sh <worktree at the head, artifacts placed> <review dir> <scratch dir> <label suffix> <repeats> <project> [VAR=value ...]
set -u
WT=$1; D=$2; SCR=$3; suffix=$4; n=$5; project=$6; shift 6
cd "$WT"
src=e2e/composer-inspector-safety.spec.ts
cp $src e2e/zz-accept-closewait-with.spec.ts
grep -v -e 'Closing gives focus back to the panel.s own button a moment later' -e 'await expect(page.getByTestId("toggle-inspector")).toBeFocused();' $src > e2e/zz-accept-closewait-without.spec.ts
mkdir -p "$D/outputs/closewait"
{
  echo "$(date -u +%H:%M:%S) UTC: copies for $suffix"
  echo "   with:    sha256 $(sha256sum e2e/zz-accept-closewait-with.spec.ts | cut -c1-64) (the head's spec: $(sha256sum $src | cut -c1-16)...)"
  echo "   without: sha256 $(sha256sum e2e/zz-accept-closewait-without.spec.ts | cut -c1-64); lines that differ from the head's spec:"
  diff $src e2e/zz-accept-closewait-without.spec.ts | sed 's/^/      /'
  echo "   the same two lines are what ef61734 added: $(git show ef61734 -- $src | grep -c '^+  ')"
} >> "$D/outputs/closewait/progress.txt"
for which in without with; do
  "$D/probes/spec-runs.sh" "$WT" "$D" "$SCR" closewait "$which-the-wait-$suffix" zz-accept-closewait-$which.spec.ts REVIEW_PROJECT=$project REVIEW_PORT=3395 "$@" -- -g "M3 360x640|C1 640x360" --repeat-each "$n"
  f="$D/outputs/closewait/$which-the-wait-$suffix.txt"
  # Keep the result lines and the first lines of each failure; the full reporter output is long and repeats itself.
  { grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$f"; echo; echo "failures by the step that failed (count, step):"; grep -E '^\s+(Error|TimeoutError): ' "$f" | cut -c1-200 | sort | uniq -c; grep -E '^\s+(Expected|Received|Locator): ' "$f" | cut -c1-160 | sort | uniq -c; echo; echo "failed tests (count, title):"; grep -E '^\s+[0-9]+\) \[' "$f" | sed -E 's/^\s+[0-9]+\) //' | cut -c1-230 | sort | uniq -c; } > "$f.summary"
  mv "$f.summary" "$f"
done
