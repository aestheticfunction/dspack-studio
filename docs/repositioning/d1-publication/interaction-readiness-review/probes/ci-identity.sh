#!/usr/bin/env bash
# Interaction-readiness review: the exact-head CI run, read from GitHub (GET requests only).
# Usage: ci-identity.sh <owner/repo> <run id> <head sha> <base sha> <local repository>
set -u
REPO=$1; RUN=$2; H=$3; B=$4; LOCAL=$5
echo "== run $RUN"
gh api repos/$REPO/actions/runs/$RUN --jq '{id, name, event, status, conclusion, run_attempt, run_number, head_branch, head_sha, created_at, run_started_at, updated_at, path, pull_requests: [.pull_requests[] | {number, head: .head.sha, base: .base.sha}]}'
echo "head_sha equals the reviewed head: $([ "$(gh api repos/$REPO/actions/runs/$RUN --jq .head_sha)" = "$H" ] && echo yes || echo NO)"
echo
echo "== attempts (a rerun would add one)"
n=$(gh api repos/$REPO/actions/runs/$RUN --jq .run_attempt); echo "run_attempt: $n"
echo
echo "== jobs and steps"
gh api "repos/$REPO/actions/runs/$RUN/jobs?per_page=100&filter=all" --jq '.jobs[] | "\(.name)  id \(.id)  attempt \(.run_attempt)  \(.status)/\(.conclusion)  \(.started_at) .. \(.completed_at)", (.steps[] | "      \(.number). \(.name): \(.conclusion)")'
echo
echo "== every workflow run for this head sha"
gh api "repos/$REPO/actions/runs?head_sha=$H&per_page=100" --jq '.workflow_runs[] | "\(.id) \(.name) \(.event) attempt \(.run_attempt) \(.status)/\(.conclusion) \(.created_at)"'
echo
echo "== check runs on the head"
gh api "repos/$REPO/commits/$H/check-runs?per_page=100" --jq '.check_runs[] | "\(.name)  app \(.app.slug)  \(.status)/\(.conclusion)  \(.started_at) .. \(.completed_at)"'
echo
echo "== the pull request's merge commit, as GitHub has it now, and its tree against the head's"
M=$(gh api repos/$REPO/pulls/199 --jq .merge_commit_sha); echo "merge_commit_sha: $M"
gh api repos/$REPO/git/commits/$M --jq '"tree \(.tree.sha)  parents \([.parents[].sha] | join(" "))"' 2>&1
echo "head's tree: $(git -C "$LOCAL" rev-parse $H^{tree})   (the base is an ancestor of the head, so a merge of the head into the base has the head's tree)"
