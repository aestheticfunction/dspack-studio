#!/usr/bin/env bash
# manifests.sh <commit>: every SHA256SUMS of that commit, checked in a clean extract of it
S=/tmp/claude-0/s/388941644046/scratchpad; X=$S/tr/extract; rm -rf "${X:?}"; mkdir -p $X
git -C /home/user/dspack-studio archive $1 docs | tar -x -C $X; cd $X; full=0; n=0
while read -r m; do
  all=$(grep -cE '^[0-9a-f]{64}' $m); ok=0
  # The paths in a manifest are from its own directory, or from one above it, up to the repository's root.
  d=$(dirname $m); while :; do r=$(cd $d && sha256sum -c $X/$m 2>/dev/null | grep -c ': OK$'); [ "$r" -gt $ok ] && ok=$r; [ $ok = $all ] || [ $d = . ] && break; d=$(dirname $d); done
  if [ $all = 0 ]; then continue; fi
  echo "$ok/$all $m"; n=$((n+1)); [ $ok = $all ] && full=$((full+1))
done < <(find docs -name 'SHA256SUMS*' | sort)
echo "manifests $n, verifying in full $full"
