#!/usr/bin/env bash
# queue6.sh: lane 3, once it is free: the second review's probe at the affected sizes, then F-7's window at normal speed
S=/tmp/claude-0/s/651311929823/scratchpad; cd /home/user/dspack-studio
while [ -z "$(grep -aE '^ +[0-9]+ (passed|failed)' $S/logs/i-ci-091-1.txt)" ]; do sleep 3; done
echo "start $(date -u +%T)"; $S/fix/queue2.sh final-experimental
echo "queue6 done $(date -u +%T)"
