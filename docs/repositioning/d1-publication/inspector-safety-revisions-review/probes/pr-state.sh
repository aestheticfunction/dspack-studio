#!/usr/bin/env bash
# Inspector Safety acceptance review: the state of pull request #200, read only (REST GETs). Usage: pr-state.sh <label>
# (The earlier reviews' script, with the number and the branch changed, and the comments' authors and times listed so that
# it can be seen that none is the reviewer's.)
set -u
R=aestheticfunction/dspack-studio
echo "== $1: read $(date -u +%Y-%m-%dT%H:%M:%SZ)"
gh api repos/$R/pulls/200 --jq '"state \(.state) | draft \(.draft) | merged \(.merged) | head \(.head.ref) \(.head.sha) | base \(.base.ref) \(.base.sha) | commits \(.commits) | changed files \(.changed_files) | +\(.additions) -\(.deletions) | updated \(.updated_at)"'
echo "branch head on the remote: $(gh api repos/$R/git/ref/heads/claude/friendly-volta-7nuhht --jq .object.sha)"
echo "main on the remote: $(gh api repos/$R/git/ref/heads/main --jq .object.sha)"
echo "reviews on the pull request: $(gh api "repos/$R/pulls/200/reviews?per_page=100" --jq 'length'); review comments: $(gh api "repos/$R/pulls/200/comments?per_page=100" --jq 'length'); issue comments: $(gh api "repos/$R/issues/200/comments?per_page=100" --jq 'length')"
echo "issue comments (time, author type, first words):"; gh api "repos/$R/issues/200/comments?per_page=100" --jq '.[] | "   \(.created_at) \(.user.type) \(.body | split("\n")[0] | .[0:70])"'
echo "commits, oldest first:"; gh api "repos/$R/pulls/200/commits?per_page=100" --jq '.[] | "   \(.sha[0:7]) \(.commit.committer.date) \(.commit.message | split("\n")[0] | .[0:90])"'
echo
