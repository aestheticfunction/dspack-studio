#!/usr/bin/env bash
# Recovery UX review: CI run 50634464804 as GitHub reports it (read-only REST). Usage: ci-identity.sh <repository checkout>
set -u
R=aestheticfunction/dspack-studio; RUN=50634464804; HEAD=95494f33f6deb5092ef6f37291c183e8db8c815f; BASE=0f6dd7b542152a3f66abd2ddc5f03e9cacd93967
echo "read $(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "== the run"
gh api repos/$R/actions/runs/$RUN --jq '"\(.name) | event \(.event) | attempt \(.run_attempt) | head_sha \(.head_sha) | head_branch \(.head_branch) | status \(.status) | conclusion \(.conclusion) | created \(.created_at) | updated \(.updated_at) | workflow \(.path)"'
echo "== its jobs and steps"
gh api "repos/$R/actions/runs/$RUN/jobs?per_page=100" --jq '.jobs[] | "\(.name) (job \(.id)): \(.conclusion); \(.started_at) to \(.completed_at)", (.steps[] | "   \(.number). \(.name): \(.conclusion)")'
echo "== every run for the head commit"
gh api "repos/$R/actions/runs?head_sha=$HEAD&per_page=100" --jq '.workflow_runs[] | "\(.id) \(.name) \(.event) attempt \(.run_attempt) \(.status) \(.conclusion) \(.created_at)"'
echo "== every run for the branch"
gh api "repos/$R/actions/runs?branch=claude/determined-hypatia-sehtfo&per_page=100" --jq '.workflow_runs[] | "\(.id) \(.name) \(.event) \(.head_sha[0:7]) attempt \(.run_attempt) \(.conclusion) \(.created_at)"'
echo "== check runs on the head commit"
gh api "repos/$R/commits/$HEAD/check-runs?per_page=100" --jq '.check_runs[] | "\(.name) | \(.app.slug) | \(.status) | \(.conclusion) | \(.completed_at)"'
echo "== the merge commit CI checked out, and its tree against the head's"
cd "$1"
git fetch -q origin "refs/pull/198/merge" 2>/dev/null && M=$(git rev-parse FETCH_HEAD) || M=unavailable
echo "refs/pull/198/merge now: $M; parents: $(git log -1 --format=%P $M 2>/dev/null)"
echo "tree of the merge: $(git rev-parse $M^{tree} 2>/dev/null); tree of the head: $(git rev-parse $HEAD^{tree})"
git merge-base --is-ancestor $BASE $HEAD && echo "the base $BASE is an ancestor of the head (the merge adds nothing to the head's tree)"
