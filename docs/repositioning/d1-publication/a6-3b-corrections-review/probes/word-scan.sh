#!/usr/bin/env bash
# REVIEW-ONLY (second round; the corrections' own words added at the end). The reviewer's own list of A6.3b words and identifiers (not the PR's marker list), counted as files
# containing each, in the head's default, experimental and local-only artifacts.
# Usage: word-scan.sh <apps/composer dir of the head worktree>
cd "$1"
printf '%-48s %8s %14s %10s\n' "word" "default" "experimental" "local-only"
while IFS= read -r w; do
  [ -z "$w" ] && continue
  c() { grep -rlF -- "$w" "$1" 2>/dev/null | wc -l; }
  printf '%-48s %8s %14s %10s\n' "$w" "$(c out)" "$(c out-experimental)" "$(c out-local)"
done <<'WORDS'
Save a copy
Restore a copy
What arrived
did not finish
Finish restoring
Remove what was copied
Before you save
Check again
composer.experimental.restore.
.restoring
restoreNotice
save-copy-dialog
save-blocked-alert
what-arrived
restore-rows
restore-row-
restore-line
Restored copy
-screens-and-journeys
This project cannot be saved yet
Before an agent can use them
Kept, but this build cannot open it
could not be restored
Restoring
experimentalCompositions
composer.experimental.workspace.
Save project file
Open project file
import-project
The restore stopped because of a problem Composer didn
The file you chose is not affected
Check your projects below
expected-missing
WORDS
