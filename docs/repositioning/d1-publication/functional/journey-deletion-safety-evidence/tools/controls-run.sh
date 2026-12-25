#!/usr/bin/env bash
# controls-run.sh <workers> <names...>: the spec's tests that stand for every criterion (one size where several repeat one test) against each control's
# artifact, one after the other; a control that they do not catch is run again with the whole spec
S=/tmp/claude-0/s/764485269694/scratchpad; W=$1; shift; G='J1 mouse|J2 every|J2 1440x900, the text at 200|J3 390x844, normal|J4 |J5 390x844 pinched to (2|3)|J6 390x844|J7 (mouse|.PJS)|J8 390x844, preview|J9 |J10 |J11 '
for n in "$@"; do
  while [ ! -f $S/art/nc-$n/index.html ] || pgrep -f "build-one.sh wt1.* $n( |$)" >/dev/null && ! grep -q "^$n built" $S/logs/nc-build.txt; do sleep 3; done
  WORKERS=$W $S/tools/spec.sh nc-$n ${CPORT:-4551} nc-$n --grep "$G" > $S/nc/$n.run.txt 2>&1
  { echo "# $n"; python3 $S/tools/summary.py $S/pw/playwright-composer-smoke-config-ts-nc-$n.json -q | cut -c1-330; } > $S/nc/$n.txt
  echo "$n $(sed -n 2p $S/nc/$n.txt) $(date -u +%H:%M:%S)"
done
