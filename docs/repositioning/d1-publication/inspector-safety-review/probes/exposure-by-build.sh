#!/usr/bin/env bash
# Inspector Safety acceptance review: in which built artifact each inventoried control's own text or test id is present.
# Usage: exposure-by-build.sh <apps/composer directory with out, out-experimental, out-local built at the head>
# Counts files under each artifact that contain the marker (JS, HTML and text payloads). A count of 0 means the control's
# code is not shipped in that artifact at all. Markers are test ids or texts that occur whole in the built files; three
# first tried ("Approve on this device", "Remove step", "Approve for A2UI") were dropped because the built text is split or
# is shared with other controls, so their counts said nothing.
set -u
cd "$1"
printf '%-58s %8s %13s %11s\n' "marker (control)" default experimental local-only
while IFS='|' read -r marker what; do
  [ -z "$marker" ] && continue
  row=""
  for d in out out-experimental out-local; do row="$row $(grep -rlF -- "$marker" "$d" 2>/dev/null | wc -l)"; done
  set -- $row
  printf '%-58s %8s %13s %11s\n' "$marker ($what)" "$1" "$2" "$3"
done <<'M'
Really remove?|IS-RL-10 the default Projects page's confirmation
approve-protocol|IS-RL-11 the approval dialog
Remove what was copied|IS-RL-12 an unfinished restore
project-remove|IS-RL-12 a project's card menu
Discard draft v|IS-RL-12 the version menu
bw-step-remove|IS-RL-13 Build: Remove step
Stop publishing|IS-RL-14 connected
Publish to an agent group|IS-RL-14 connected
pg-withdraw-confirm-button|IS-RL-8 the Playground's withdrawal (this increment)
withdraw-confirm-button|IS-RL-1 and IS-RL-6 (this increment)
restore-confirm-button|IS-RL-7 and IS-RL-6 (this increment)
state-remove-confirm|F-5 a state's removal (this increment)
M
