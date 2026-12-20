#!/usr/bin/env bash
# Recovery UX review: the pull request's state, read only (REST). Usage: pr-state.sh <label>
set -u
R=aestheticfunction/dspack-studio
echo "== $1: read $(date -u +%Y-%m-%dT%H:%M:%SZ)"
gh api repos/$R/pulls/198 --jq '"state \(.state) | draft \(.draft) | merged \(.merged) | head \(.head.ref) \(.head.sha) | base \(.base.ref) \(.base.sha) | commits \(.commits) | changed files \(.changed_files) | +\(.additions) -\(.deletions) | mergeable_state \(.mergeable_state) | updated \(.updated_at) | review comments \(.review_comments) | comments \(.comments)"'
echo "branch head on the remote: $(gh api repos/$R/git/ref/heads/claude/determined-hypatia-sehtfo --jq .object.sha)"
echo "main on the remote: $(gh api repos/$R/git/ref/heads/main --jq .object.sha)"
echo "reviews on the pull request: $(gh api "repos/$R/pulls/198/reviews?per_page=100" --jq 'length'); issue comments: $(gh api "repos/$R/issues/198/comments?per_page=100" --jq 'length')"
echo "commits, oldest first:"; gh api "repos/$R/pulls/198/commits?per_page=100" --jq '.[] | "   \(.sha[0:7]) \(.commit.committer.date) \(.commit.message | split("\n")[0])"'
