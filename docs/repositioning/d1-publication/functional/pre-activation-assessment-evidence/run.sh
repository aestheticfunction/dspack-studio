#!/usr/bin/env bash
# run.sh <label> <config> <NAME> <HOST> <HOSTNAMES> <FROM> <MIGRATION> : wrangler 4.146.0's real `deploy`, against the stand-in only. The proxy is unset and pointed nowhere, so nothing can leave this machine.
: "${H:?a scratch directory}"; L=$1; rm -f $H/$L.jsonl
LOG=$H/$L.jsonl NAME=$3 HOST=$4 HOSTNAMES=$5 FROM=$6 MIGRATION=$7 node $H/fake-cf.mjs > $H/$L.port & S=$!; sleep 0.6; P=$(cat $H/$L.port)
env -i PATH="$PATH" HOME=$H/home CI=1 WRANGLER_SEND_METRICS=false CLOUDFLARE_API_TOKEN=not-a-token CLOUDFLARE_ACCOUNT_ID=acct CLOUDFLARE_API_BASE_URL=http://127.0.0.1:$P/client/v4 HTTPS_PROXY=http://127.0.0.1:9 HTTP_PROXY= NO_PROXY=127.0.0.1 \
 timeout 60 node ${WRANGLER:?the folder of wrangler 4.146.0}/bin/wrangler.js ${8:-deploy} --config $2 > $H/$L.out 2>&1; echo "$L exit $?"; kill $S 2>/dev/null
sed 's/\x1b\[[0-9;]*m//g' $H/$L.out | grep -E "ERROR|Uploaded|Deployed|No targets|refused|No access|Current Version|WARNING|differs|custom domain|failed" | cut -c1-200
