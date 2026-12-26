#!/usr/bin/env bash
# queue7.sh: each negative control against the tests that should notice it
S=/tmp/claude-0/s/651311929823/scratchpad; B=composer-inspector-safety.spec.ts,composer-confirmations.spec.ts; CI=$S/fc/few.conf
FONTCONFIG_FILE=$CI $S/tools/spec.sh ncx-beside-not-kept 7800 nc-beside-not-kept 1 $B -g "E3 (280x620|280x653|300x580) Sample|Q8 280x653"
FONTCONFIG_FILE=$CI $S/tools/spec.sh ncx-half-the-row 7810 nc-half-the-row 1 $B -g "M3 360x640|Q8 360x640"
$S/tools/spec.sh ncx-not-looked-at-again 7820 nc-not-looked-at-again 1 $B -g "E3 320x568 Sample"
echo "queue7 done $(date -u +%T)"
