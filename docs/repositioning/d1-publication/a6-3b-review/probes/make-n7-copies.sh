#!/usr/bin/env bash
# REVIEW-ONLY. Writes two copies of the pull request's own two-tab spec beside it, for repetition next to the corrected
# N7. Neither is part of PR #196. Usage: make-n7-copies.sh <worktree of 6c9f2fe with a51cdd4 fetched>
set -euo pipefail
cd "$1"
# 1. N7 exactly as it was at a51cdd4, the commit whose CI run failed.
git show a51cdd4:e2e/composer-a6-3b-tabs.spec.ts | sed 's/test.describe("A6.3b: two tabs"/test.describe("REVIEW the N7 of a51cdd4, unchanged"/' > e2e/zz-review-n7-a51cdd4.spec.ts
# 2. The corrected file with its three idle waits taken out again (the reloaded tab's wait for Build is kept).
sed -e 's/await reshowOnceIdle(page, [a-z]*);/await reshow(page);/' -e 's/test.describe("A6.3b: two tabs"/test.describe("REVIEW original-N7 copy"/' e2e/composer-a6-3b-tabs.spec.ts > e2e/zz-review-n7-original.spec.ts
