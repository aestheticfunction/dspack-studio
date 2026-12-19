#!/bin/bash
# usage: extract.sh <test-job-log.txt>  (colour codes already stripped)
f="$1"
echo "## unit totals (per package)"; grep -E 'test: +(Test Files|Tests) ' "$f" | sed -E 's/ +/ /g'
echo "## playwright totals"; grep -nE '^ +[0-9]+ (passed|skipped|failed|flaky|did not run|interrupted)' "$f"
echo "## gates and isolation"; grep -E 'matches its lock|check-default-artifact:|check-experimental-deploy:' "$f" | sort | uniq -c
echo "## interop"; grep -E '190/190|journeys|s3-interop' "$f" | head -8
echo "## performance"; grep -nEi 'ratio|overview|strip' "$f" | grep -Ei 'ratio|median|limit|watch' | head -20
echo "## typecheck"; grep -cE 'typecheck: Done|typecheck\$ ' "$f"
echo "## error / retry / flaky lines"; grep -nE '##\[error\]|##\[warning\]|flaky|retry #|Retry' "$f" | head -20; echo "(end)"
