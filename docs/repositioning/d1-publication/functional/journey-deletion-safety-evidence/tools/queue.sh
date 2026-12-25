#!/usr/bin/env bash
# queue.sh <jobs at once> <file of lines "name|command">: each command's output to ev/sweep/<name>.txt
S=/tmp/claude-0/s/764485269694/scratchpad; cd $S
xargs -P $1 -d '\n' -I{} bash -c 'l="$1"; n="${l%%|*}"; c="${l#*|}"; { echo "\$ $c"; eval "$c" 2>&1; } > ev/sweep/$n.txt; echo "$n done $(date -u +%H:%M:%S)"' _ {} < $2
