#!/bin/bash
# CSA-3 local regression: unit tests, typecheck, then the browser specs against the candidate's experimental artifact (already served on 3315).
S=/tmp/claude-0/s/010421114010/scratchpad
cd /home/user/dspack-studio
date -u +"start %H:%M:%S" > $S/regress/times.txt
(pnpm --filter composer test > $S/regress/unit-composer.log 2>&1; echo "exit $?" >> $S/regress/unit-composer.log)
date -u +"unit done %H:%M:%S" >> $S/regress/times.txt
(pnpm -r typecheck > $S/regress/typecheck.log 2>&1; echo "exit $?" >> $S/regress/typecheck.log)
date -u +"typecheck done %H:%M:%S" >> $S/regress/times.txt
rm -f $S/obs/final-*.jsonl
(TAG=final-091 ONLY=composer-receipts.spec.ts PROJECT=composer-experimental WORKERS=3 CSA_OBS=$S/obs/final-091.jsonl pnpm exec playwright test --config rr.config.ts > $S/regress/receipts-091.log 2>&1; echo "exit $?" >> $S/regress/receipts-091.log)
(TAG=final-10 ONLY=composer-receipts.spec.ts PROJECT=composer-experimental-a2ui-1.0 WORKERS=3 CSA_OBS=$S/obs/final-10.jsonl pnpm exec playwright test --config rr.config.ts > $S/regress/receipts-10.log 2>&1; echo "exit $?" >> $S/regress/receipts-10.log)
date -u +"receipts done %H:%M:%S" >> $S/regress/times.txt
(TAG=reg-foundation ONLY=composer-confirmations.spec.ts,composer-confirm-dialogs.spec.ts PROJECT=composer-experimental WORKERS=3 pnpm exec playwright test --config rr.config.ts > $S/regress/foundation.log 2>&1; echo "exit $?" >> $S/regress/foundation.log)
date -u +"foundation done %H:%M:%S" >> $S/regress/times.txt
(TAG=reg-around ONLY=composer-authoring.spec.ts,composer-states.spec.ts,composer-a4-data-fields.spec.ts,composer-promotion.spec.ts,composer-v6b.spec.ts,composer-v5-journeys.spec.ts,composer-v6-close.spec.ts,composer-inspector-safety.spec.ts,composer-interaction-readiness.spec.ts,composer-a6-3a-r1.spec.ts,composer-recovery-ux.spec.ts PROJECT=composer-experimental WORKERS=3 pnpm exec playwright test --config rr.config.ts > $S/regress/around.log 2>&1; echo "exit $?" >> $S/regress/around.log)
date -u +"around done %H:%M:%S" >> $S/regress/times.txt
echo done >> $S/regress/times.txt
