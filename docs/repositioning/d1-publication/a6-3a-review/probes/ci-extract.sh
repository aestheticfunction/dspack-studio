#!/bin/bash
# Extract the totals actually printed in a CI test-job log. Read-only.
f=$1
strip() { sed -E 's/^[0-9T:.\-]+Z //; s/\x1b\[[0-9;]*m//g'; }
echo "## file $(basename $f) lines=$(wc -l < $f)"
echo "## ##[error] lines: $(grep -c '##\[error\]' $f)"
echo "## vitest package totals (Test Files / Tests)"
strip < $f | grep -E "^(apps|packages)/[^ ]+ test: +(Test Files|Tests) " | sed -E 's/ +/ /g'
echo "## playwright totals"
strip < $f | grep -nE "^ *[0-9]+ (passed|skipped|failed|flaky|did not run)" 
echo "## flaky/retry/failed mentions"
strip < $f | grep -ciE "flaky|retry #|✘" 
echo "## artifact and isolation checks"
strip < $f | grep -E "check-default-artifact|check-experimental-deploy|matches its lock|journeys|checks ok|190/190" | sort | uniq -c | head -20
echo "## performance ratios"
strip < $f | grep -iE "ratio|overview|strip" | grep -E "[0-9]\.[0-9]{2}" | head -20
