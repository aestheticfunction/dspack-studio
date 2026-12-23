#!/bin/bash
# controls-run.sh <out dir> [control...]: each built control against the tests it should fail, both A2UI projects at once, two controls at a time.
S=/tmp/claude-0/s/425343739498/scratchpad; O=$1; shift; L=${@:-$(python3 $S/tools/controls.py list | cut -f1)}; P=3500
for N in $L; do P=$((P+10)); G=$(python3 $S/tools/controls.py list | awk -F'\t' -v n=$N '$1==n{print $3}')
  BASE=$P W=1 $S/tools/both.sh nc-$N-experimental $N $O composer-inspector-safety.spec.ts -g "($G)" & 
  while [ $(jobs -rp | wc -l) -ge 2 ]; do wait -n; done; done; wait
