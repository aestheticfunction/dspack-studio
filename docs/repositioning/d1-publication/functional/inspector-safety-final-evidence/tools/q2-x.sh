S=/tmp/claude-0/s/425343739498/scratchpad; R=$S/x/out/review-walk; export PROBES=/tmp/claude-0/s/425343739498/scratchpad/x/q2root/e2e; until grep -q exp-1.0-done $S/x/chain.txt; do sleep 5; done
REVIEW_PART=Q2 REVIEW_OBS=$R/Q2-0.9.1.jsonl $S/tools/pw.sh x-experimental 3850 composer-experimental 1 zz-review-ir.spec.ts -g "Q2 " > $R/Q2-0.9.1.txt 2>&1 &
REVIEW_PART=Q2 REVIEW_OBS=$R/Q2-1.0.jsonl $S/tools/pw.sh x-experimental 3851 composer-experimental-a2ui-1.0 1 zz-review-ir.spec.ts -g "Q2 " > $R/Q2-1.0.txt 2>&1 &
wait; echo Q2-DONE; tail -3 $R/Q2-*.txt
