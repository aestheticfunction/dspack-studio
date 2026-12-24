#!/usr/bin/env bash
# The final build (4410): the review's probes, unedited, and this increment's sweeps; the reviewed head (4401) beside it where a comparison is wanted.
S=/tmp/claude-0/s/388941644046/scratchpad; export PLAYWRIGHT_BROWSERS_PATH=$S/pw
D=/home/user/dspack-studio/docs/repositioning/d1-publication; R=$D/project-deletion-safety-review/probes; N=$D/functional/project-deletion-safety-revisions-evidence; O=$N/review-probes/at-8029ce9; L=corrected; P=4410; B=http://127.0.0.1:$P
t () { echo "$1 finished $(date -u +%H:%M:%SZ)"; }
cd $R; bash run-under-bar.sh $L $P $O/under-bar
cd $N/probes; mkdir -p $N/gap
for a in "corrected 4410" "corrected-as-first-made 4406" "head 4401"; do set -- $a; for z in 600x960 768x1024; do PDS_LABEL=$1 PDS_BASE=http://127.0.0.1:$2 timeout 900 node in-the-gap.mjs $z > $N/gap/$1-$z.txt 2>&1 & done; [ "$1" = corrected-as-first-made ] && wait; done; wait; t gap
bash $S/tr/sweep-one-place.sh corrected 4410 $N/passing/one-place; t "sweep, corrected"
cd $R; bash run-pinch.sh $L $P $O/pinch 1.8,3 0,1 1024x768m 844x390m 412x915m,390x844m 768x1024m,1280x720d
mkdir -p $O/deliberate $O/repeat
RV_BASE=$B RV_LABEL=$L RV_OBS=$O/deliberate/$L-observations.jsonl RV_SEMANTICS=$O/deliberate/$L-stored-after-removal.json node rv-deliberate.mjs - > $O/deliberate/$L.txt 2>&1; t deliberate
i=0; for z in 320x568,390x844 540x720,844x390 1024x768,1440x900 1920x1080,2560x1440; do RV_BASE=$B RV_LABEL=$L RV_OBS=$O/repeat/$L-$i-observations.jsonl timeout 1500 node rv-repeat.mjs $z - 1 > $O/repeat/$L-$i.txt 2>&1 & i=$((i+1)); done; wait; t repeat
bash $S/tr/sweep-one-place.sh head 4401 $N/failing-first/one-place; t "sweep, head"
echo "chain finished"
