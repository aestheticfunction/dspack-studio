#!/usr/bin/env bash
# Recovery UX review: the candidate's unit file, each version against each version of the code.
# Usage: unit-failing-first.sh <worktree with dependencies installed; left detached at the head>
set -u
cd "$1/apps/composer"
T=experimental/portability
run () { npx vitest run "$T/$1" 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "^ +(×|✓|→)|Test Files|      Tests |FAIL|not a function|AssertionError" | cut -c1-260; }
changed () { git diff --stat "$1" "$2" -- apps/composer/experimental apps/composer/app packages ':!apps/composer/experimental/portability/recovery-ux.test.ts' 2>/dev/null | tail -1; }
git checkout -q --detach 49ae668
echo "== (1) 49ae668 (the tests as corrected). Source files that differ from main 0f6dd7b, the unit file aside: $(cd "$1" && changed 0f6dd7b 49ae668 || true)"
echo "(no line above after the colon: no source file differs from main)"
run recovery-ux.test.ts
echo
echo "== (2) 35e6319's unit file (as first committed), against the same code"
git show 35e6319:apps/composer/$T/recovery-ux.test.ts > $T/zz-review-ff-35e6319.test.ts
run zz-review-ff-35e6319.test.ts
rm -f $T/zz-review-ff-35e6319.test.ts
git checkout -q --detach 95494f33f6deb5092ef6f37291c183e8db8c815f
echo
echo "== (3) 35e6319's unit file against the head's code (E-3: its last S1 test forbids the sentence its own equality test requires)"
git show 35e6319:apps/composer/$T/recovery-ux.test.ts > $T/zz-review-ff-35e6319.test.ts
run zz-review-ff-35e6319.test.ts
rm -f $T/zz-review-ff-35e6319.test.ts
echo
echo "== (4) the head $(git rev-parse HEAD): recovery-ux.test.ts"
run recovery-ux.test.ts
echo
echo "worktree left at $(git rev-parse HEAD); status: $(git status --porcelain | wc -l) changed or untracked files"
