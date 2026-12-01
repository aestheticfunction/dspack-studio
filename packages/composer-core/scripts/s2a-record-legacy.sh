#!/bin/bash
# Re-record the S2a acceptance golden with the host as it was before the extraction (0562fa4), then restore.
# Usage: packages/composer-core/scripts/s2a-record-legacy.sh   (from a clean checkout of this branch)
# Every case of acceptance.test.ts is run against host.ts and index.ts exactly as they were at 0562fa4, before
# acceptance.ts existed, with only the host-side half of the test (the pure-function half needs acceptance.ts).
# The working files are restored on exit, whatever happens.
set -e
cd "$(dirname "$0")/../src/compositions"
P=$(mktemp -d)
cp host.ts index.ts acceptance.ts acceptance.test.ts acceptance.golden.json $P/
restore() { cp $P/host.ts $P/index.ts $P/acceptance.ts $P/acceptance.test.ts .; }
trap restore EXIT
python3 - "$P" <<'EOF'
import sys
P=sys.argv[1]
s=open(f'{P}/acceptance.test.ts').read()
def rep(a,b):
    global s
    assert s.count(a)==1, a[:80]
    s=s.replace(a,b)
rep('import { idempotencyKey, inputIssue, judgeAction, judgeSettle, type ActionJudgment, type ActionState, type IssuedSurface, type SettleJudgment } from "./acceptance";\nimport { deepFreeze } from "./governance";\n','')
rep('import { actionOfMessage, actionReason, createHost, inputIssueText, inputValueIssue, recheck, settleReason, type ActionEvent,','import { createHost, recheck, type ActionEvent,')
rep('import { compositionPins, pinsFor, type Instance } from "./instantiate";','import { compositionPins, type Instance } from "./instantiate";')
i=s.index('/** The state the host holds before the step, as plain data'); j=s.index('export async function runCase(c: Case) {')
s=s[:i]+s[j:]
rep('  const data = await stateOf(w);\n  const pure = pureAnswer(step, data, w.host.current(), w.host.commitments());\n','')
rep('return { w, step, result, pure, data, observed:','return { w, step, result, observed:')
s=s[:s.index('describe("S2a: the host and the pure functions agree')]
open(f'{P}/phase1.test.ts','w').write(s)
EOF
git show 0562fa4:packages/composer-core/src/compositions/host.ts > host.ts
git show 0562fa4:packages/composer-core/src/compositions/index.ts > index.ts
rm acceptance.ts
cp $P/phase1.test.ts acceptance.test.ts
git diff --quiet 0562fa4 -- host.ts index.ts && echo "recording with host.ts and index.ts exactly as at 0562fa4 (no acceptance.ts)"
(cd ../.. && S2A_RECORD=1 timeout 300 npx vitest run src/compositions/acceptance.test.ts 2>&1 | grep -E "×|Tests |→")
echo "re-recorded acceptance.golden.json with the pre-extraction host"
