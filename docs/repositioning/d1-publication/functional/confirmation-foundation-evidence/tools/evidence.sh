#!/usr/bin/env bash
# evidence.sh: gathers the runs' logs and observations into the evidence directory
S=/tmp/claude-0/s/651311929823/scratchpad; cd /home/user/dspack-studio; E=docs/repositioning/d1-publication/functional/confirmation-foundation-evidence
rm -rf $E/passing $E/controls $E/regression $E/sweeps $E/stored $E/review-probe $E/found
mkdir -p $E/{passing,controls,regression,sweeps,stored,found,f7/after,f7/before,tools,isolation,pictures}
sum() { python3 $S/tools/sum-observations.py "$1"; }; nows() { grep -v WebServer "$1"; }
# the shared spec at the last application commit
for v in 091:a2ui-0.9.1 10:a2ui-1.0; do cat $S/logs/q${v%%:*}-?.txt > $E/passing/experimental-${v#*:}.txt; cp $S/passing3/observations-${v#*:}.jsonl $E/passing/; done
nows $S/logs/loc3-shared.txt > $E/passing/local-only-shared.txt; nows $S/logs/loc3-approval.txt > $E/passing/local-only-approval-in-a-project.txt; cp $S/localrun3/observations.jsonl $E/passing/observations-local-only.jsonl
{ echo "# 'did more': presses that acted, reached another control, or left the acting button nearer than 36 px, the page moved or its place unsaid"
  echo; echo "## main, A2UI 0.9.1"; sum $E/failing-first/observations-main.jsonl
  echo; echo "## here, 71b0edff, A2UI 0.9.1"; sum $E/passing/observations-a2ui-0.9.1.jsonl
  echo; echo "## here, 71b0edff, A2UI 1.0"; sum $E/passing/observations-a2ui-1.0.jsonl
  echo; echo "## here, 71b0edff, local-only: the Sample's approval is the connected authority's there, CSA-2's; a project's is in local-only-approval-in-a-project.txt"; sum $E/passing/observations-local-only.jsonl; } > $E/passing/summary.txt
cp $S/passing/two-added-tests-at-main.txt $E/failing-first/; cp $S/found/three-tests-at-main.txt $E/failing-first/three-added-tests-at-main.txt
# what was found and corrected, at the commits that had it
cp $S/found/sweep-pinched-3-at-13cc3732.txt $S/found/three-tests-at-13cc3732.{txt,jsonl} $E/found/; cat $S/logs/p10-1.txt > $E/found/spec-fault-toast-at-13cc3732-a2ui-1.0.txt; { cat $S/passing/again-after-10b44380.txt; cat $S/logs/toast091-1.txt $S/logs/toast10-1.txt; } > $E/found/spec-fault-toast-corrected-five-times.txt
grep -hE "✘|passed|failed" $S/logs/r091-1.txt $S/logs/r091-2.txt $S/logs/r091-3.txt $S/logs/r091-4.txt | cut -c1-260 > $E/found/I4-and-R3-at-9ae53d7d.txt
# sweeps
for t in widths reduced-motion long-gaps pinch-1.5 pinch-3; do cp $S/sweeps/$t.jsonl $E/sweeps/; done; cp $S/sweeps/narrow.jsonl $S/land/*.jsonl $E/sweeps/
{ for t in widths reduced-motion long-gaps pinch-1.5 pinch-3; do echo "## $t: $(head -1 $S/sweeps/$t.txt)"; sum $S/sweeps/$t.jsonl; echo; done
  echo "## landscape phones: 800x360, 667x375, 640x320, 932x430: $(grep '== land' $S/land/run.txt)"; sum $S/land/landscape-phones.jsonl; echo "   The three that failed:"; grep "✘" $S/land/run.txt | tail -3
  echo "   Discard the outline, twice: a toast covered the control for its six seconds, so nothing was pressed. Structure Remove: the canvas behind the drawer brought the selected element into view once; the control had not moved."
  echo; echo "## the same three once the toast had gone and the canvas had settled: $(cat $S/land/again-6*.txt | paste -sd' ')"; cat $S/land/again-6*.jsonl > $S/land/both.tmp; sum $S/land/both.tmp
  echo; echo "## narrow windows, asked once: $(head -1 $S/sweeps/narrow.txt)"; python3 - <<'PY'
import json
for l in open('/tmp/claude-0/s/651311929823/scratchpad/sweeps/narrow.jsonl'):
    r=json.loads(l); print(f"{r['size']:<9}{r['name']:<26} asked {r['asked']}, acting button outside what is seen {r['outside']}, least {r['least']} px, wrong {len(r['wrong'])}")
PY
} > $E/sweeps/summary.txt
# the second review's probe, if it ran
if [ -f $S/review/here-A.jsonl ]; then mkdir -p $E/review-probe; for p in D DT K A; do cat $S/logs/rv-here-$p-?.txt > $E/review-probe/$p.txt; gzip -9nc $S/review/here-$p.jsonl > $E/review-probe/$p-observations.jsonl.gz; done; fi
# controls
for n in $(python3 -I $S/tools/controls.py list); do cp $S/nc/$n.diff $S/nc/$n.txt $E/controls/; done; cp $S/nc/s7-two-at-once-added-test.log $E/controls/s7-two-at-once-added-test.txt; python3 -I $S/tools/nctable.py > $E/controls/table.md
# regression
for r in r091 r091b r091c r10; do cat $S/logs/$r-?.txt | gzip -9n > $E/regression/$r.txt.gz; done; for r in typecheck unit; do gzip -9nc $S/regression/$r.log > $E/regression/$r.log.gz; done; cp $S/regression/unit-exit.txt $S/regression/other-suites.txt $E/regression/
for x in local agent-experimental agent smoke; do gzip -9nc $S/regression/suite-$x.log > $E/regression/suite-$x.log.gz; done
{ python3 $S/tools/coverage.py composer-experimental r091 r091b r091c; echo; python3 $S/tools/coverage.py composer-experimental-a2ui-1.0 r10; } > $E/regression/coverage.txt
cat $S/logs/r3h-?.txt > $E/regression/R3-again-here.txt; cat $S/logs/r3m-?.txt > $E/regression/R3-again-main.txt
cp $S/iso/{default,experimental,local,builds-here,builds-main}.txt $S/iso/what-changed.py $E/isolation/
cp $S/stored/*.jsonl $S/stored/*.txt $E/stored/
rm -rf $E/pictures; mkdir -p $E/pictures; cp -r $S/pictures/{main,here} $E/pictures/
cp $S/tools/{art.sh,spec.sh,local.sh,controls.py,controls-build.sh,controls-run.sh,sweeps.sh,review-probe.sh,build-three.sh,final.sh,final2.sh,final3.sh,sum-observations.py,wrapper.config.ts,evidence.sh,coverage.py,nctable.py,stored-compare.py,other-suites.sh} $S/f7-window.sh $S/tools/zz-csa-{pictures,stored,narrow}.spec.ts $E/tools/
du -sh $E; find $E -type f | wc -l
