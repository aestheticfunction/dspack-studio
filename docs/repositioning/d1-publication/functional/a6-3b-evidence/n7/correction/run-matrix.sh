#!/usr/bin/env bash
# Local verification only. Each row: name, copy, N7_MODE, repetitions. Results in n7c/<name>/.
set -u
N=/tmp/claude-0/s/011906504873/scratchpad/n7c
cd /home/user/dspack-studio
row() {
  local name=$1 file=$2 mode=$3 reps=$4
  mkdir -p $N/$name
  N7_MODE=$mode N7_OBS=$N/$name/obs.jsonl PLAYWRIGHT_JSON_OUTPUT_NAME=$N/$name/report.json TESTDIR=/tmp/claude-0/s/011906504873/scratchpad/pw MATCH=$file WORKERS=1 \
    timeout 1500 pnpm exec playwright test --config /tmp/claude-0/s/011906504873/scratchpad/pw/pw.config.ts --grep "N7:" --repeat-each $reps --trace retain-on-failure --output $N/$name/results --reporter=line,json > $N/$name/run.txt 2>&1
  echo "$name exit=$? $(grep -E '^\s+[0-9]+ (passed|failed|flaky)' $N/$name/run.txt | tr -s ' ' | tr '\n' ' ')"
}
for spec in "$@"; do row $spec; done
