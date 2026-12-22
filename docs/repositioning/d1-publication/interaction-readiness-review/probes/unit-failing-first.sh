#!/usr/bin/env bash
# Interaction-readiness review (after the Recovery UX review's script): the candidate's unit file, as first committed
# and as at the head, against the code of main and against the head's code.
# Usage: unit-failing-first.sh <worktree with dependencies installed; left detached at the head>
set -u
cd "$1/apps/composer"
T=experimental/portability
BASE=697aa664cd1762df12b2ef3d895adcc45e20c90e; HEAD_SHA=143e516835b447a8f51dbbca505132517b4c3a4c
run () { npx vitest run "$T/$1" 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "^ +(×|✓|→)|Test Files|      Tests |FAIL|not a function|AssertionError" | cut -c1-260; }
git checkout -q --detach $BASE
echo "== (1) main $(git rev-parse --short HEAD): the head's unit file ($(git rev-parse --short $HEAD_SHA:apps/composer/$T/interaction-readiness.test.ts)) against main's code"
git show $HEAD_SHA:apps/composer/$T/interaction-readiness.test.ts > $T/zz-review-ff-head.test.ts
run zz-review-ff-head.test.ts
echo
echo "== (2) main: the unit file as first committed (e593fc7) against main's code"
git show e593fc7:apps/composer/$T/interaction-readiness.test.ts > $T/zz-review-ff-e593fc7.test.ts
run zz-review-ff-e593fc7.test.ts
rm -f $T/zz-review-ff-head.test.ts $T/zz-review-ff-e593fc7.test.ts
git checkout -q --detach $HEAD_SHA
echo
echo "== (3) the head $(git rev-parse --short HEAD): interaction-readiness.test.ts"
run interaction-readiness.test.ts
echo
echo "== (4) the head's code: the unit file as first committed (e593fc7)"
git show e593fc7:apps/composer/$T/interaction-readiness.test.ts > $T/zz-review-ff-e593fc7.test.ts
run zz-review-ff-e593fc7.test.ts
rm -f $T/zz-review-ff-e593fc7.test.ts
echo
echo "worktree left at $(git rev-parse HEAD); status: $(git status --porcelain | wc -l) changed or untracked files"
