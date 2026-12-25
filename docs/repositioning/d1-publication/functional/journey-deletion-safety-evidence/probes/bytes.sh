#!/usr/bin/env bash
# bytes.sh: bytes.mjs on main's three artifacts and the correction's, each journey; cmp
cd "$(dirname "$0")"
for b in "default 4401 4411 " "experimental 4402 4412 experimental" "local 4403 4413 experimental"; do set -- $b
  for id in checkout returns long empty; do
    m=$(PJS_BUILD=$4 PJS_BASE=http://127.0.0.1:$2 node bytes.mjs flow.$id); h=$(PJS_BUILD=$4 PJS_BASE=http://127.0.0.1:$3 node bytes.mjs flow.$id)
    [ -n "$m" ] && [ "$m" = "$h" ] && echo "$1 $id: byte-identical, $(echo "$m" | wc -l) records, $(printf %s "$m" | wc -c) bytes, sha256 $(printf %s "$m" | sha256sum | cut -c1-16)" || { echo "$1 $id: DIFFERS"; diff <(echo "$m") <(echo "$h") | cut -c1-300; }
  done; done
