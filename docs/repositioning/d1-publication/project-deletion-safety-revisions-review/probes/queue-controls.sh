#!/usr/bin/env bash
# After the control artifacts are built: the candidate's spec against each, one at a time, each served on loopback by the
# review; then the repository's default-artifact suites (both projects) against the head's artifact.
# Usage: queue-controls.sh <scratch dir> <pids to wait for...>
set -u
S=$1; shift; cd "$(dirname "$0")"; O=$S/out
for p in "$@"; do while kill -0 $p 2>/dev/null; do sleep 5; done; done
port=4910
for d in $S/art/nc-*; do
  n=$(basename $d); port=$((port+1))
  node rv-serve.mjs $d $port > /dev/null 2>&1 & sp=$!
  sleep 1
  ./spec-run.sh $O/controls-spec $n $port 2 composer-project-deletion --project composer-product
  kill $sp
done
./spec-run.sh $O/regression smoke-suites-at-head 4901 2 "" 
