#!/usr/bin/env bash
# One run of a spec against one served artifact; the log is kept and a line is added to progress.txt.
# Usage: spec-run.sh <out dir> <name> <port> <workers> <spec filter> [more playwright arguments]
set -u
cd /home/user/dspack-studio; O=$1; N=$2; P=$3; W=$4; F=$5; shift 5; mkdir -p "$O"
RV_BASE=http://127.0.0.1:$P npx playwright test --config zz-review.playwright.config.ts "$F" --workers=$W --retries=0 --trace off --reporter=list --output /tmp/claude-0/s/680056766653/scratchpad/tr-$P "$@" > "$O/$N.txt" 2>&1
echo "$(date -u +%H:%M:%SZ) $N: $(grep -E '^  [0-9]+ (passed|failed|skipped|flaky|did not run)' "$O/$N.txt" | tr -s ' \n' ' ') [spec sha256 $(sha256sum e2e/$F* 2>/dev/null | head -1 | cut -c1-16)]" | tee -a "$O/progress.txt"
