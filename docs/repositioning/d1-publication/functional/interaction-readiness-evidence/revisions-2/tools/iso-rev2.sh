#!/bin/bash
# Second targeted revisions: isolation. The head's three artifacts (revisions-2/tools/build-one.sh head) compared with
# a520dda's (build-one.sh a520) and with 91315e9's (main's code; revisions/tools/build-three.sh's base build), each built
# in the repository's own directory, with the tools in isolation/ unchanged (as revisions/isolation was made).
cd /home/user/dspack-studio
S=/tmp/claude-0/s/888723837667/scratchpad
I=docs/repositioning/d1-publication/functional/interaction-readiness-evidence/isolation
O=docs/repositioning/d1-publication/functional/interaction-readiness-evidence/revisions-2/isolation; mkdir -p $O
H=$S/art-rev2/head; A=$S/art-rev2/a520; B=$S/art-rev/base
py() { python3 -I "$@"; echo "EXIT $?"; }
py $I/compare-artifacts.py "default, a520dda -> head" $A-default $H-default > $O/compare-default-a520dda.txt
py $I/compare-artifacts.py "default, 91315e9 -> head" $B-default $H-default > $O/compare-default-91315e9.txt
py $I/compare-artifacts.py "experimental, a520dda -> head" $A-experimental $H-experimental > $O/compare-experimental-a520dda.txt
py $I/compare-artifacts.py "local, a520dda -> head" $A-local $H-local > $O/compare-local-a520dda.txt
py $I/pair-chunks.py $A-experimental $H-experimental > $O/pair-experimental-a520dda.txt
py $I/pair-chunks.py $A-local $H-local > $O/pair-local-a520dda.txt
py $I/pair-chunks.py $B-experimental $H-experimental 337=652 22337=52652 > $O/pair-experimental-91315e9.txt
py $I/pair-chunks.py $B-local $H-local 972=953 74972=24953 > $O/pair-local-91315e9.txt
py $I/explain-chunks.py $A-experimental $H-experimental > $O/explain-experimental-a520dda.txt
py $I/explain-chunks.py $A-local $H-local > $O/explain-local-a520dda.txt
py $I/explain-chunks.py $B-experimental $H-experimental > $O/explain-experimental-91315e9.txt
py $I/explain-chunks.py $B-local $H-local > $O/explain-local-91315e9.txt
py $I/webpack-runtime.py $A-experimental $H-experimental > $O/webpack-runtime-experimental-a520dda.txt
py $I/webpack-runtime.py $A-local $H-local > $O/webpack-runtime-local-a520dda.txt
py $I/webpack-runtime-renumbered.py $B-experimental $H-experimental 337=652 > $O/webpack-runtime-renumbered-experimental-91315e9.txt
py $I/webpack-runtime-renumbered.py $B-local $H-local 972=953 > $O/webpack-runtime-renumbered-local-91315e9.txt
for f in $O/*.txt; do echo "$(basename $f): $(tail -1 $f)"; done
