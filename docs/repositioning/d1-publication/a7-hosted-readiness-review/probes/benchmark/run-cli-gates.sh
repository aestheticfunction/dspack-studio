#!/bin/bash
# Every way to ask the benchmark's command line for something it must refuse, in a real process, with the network sentinel
# preloaded. Usage: run-cli-gates.sh <worktree> <probe dir> <scratch dir>
WT=$1; P=$2; W=$3
cd "$WT/packages/block-bench"
export NETLOG="$W/netlog.txt"; : > "$NETLOG"
AUTH="$W/auth"; mkdir -p "$AUTH"
echo '{"stage":"a","ceilingUsd":10,"record":"SYNTHETIC probe, not an authorization"}' > "$AUTH/a-ok.json"
echo '{"stage":"b","ceilingUsd":9,"record":"SYNTHETIC probe"}' > "$AUTH/b.json"
echo '{"stage":"a","ceilingUsd":10.01,"record":"SYNTHETIC probe"}' > "$AUTH/a-over.json"
echo '{"stage":"a","ceilingUsd":10}' > "$AUTH/a-norecord.json"
echo '{"stage":"a","ceilingUsd":"10","record":"x"}' > "$AUTH/a-string.json"
echo 'not json' > "$AUTH/bad.json"
TOKEN="aaaa.bbbb.cccc"   # shaped like a token, signed by nobody
run() { local label=$1; shift; echo; echo "### $label"; echo "\$ $*"; "$@" 2>&1 | tail -6 | cut -c1-400; echo "exit ${PIPESTATUS[0]}"; }
cli() { env -u PILOT_ACCESS_TOKEN "${ENVV[@]}" node --import "$P/no-network.mjs" --import tsx live/benchmark/cli.ts "$@"; }
ENVV=(X=1)
run "stage c is not a stage" cli --stage c
run "stage C upper case" cli --stage C
run "H3 is not an arm" cli --stage a --arm H3
run "H2 is not in stage b" cli --stage b --arm H2
run "no --model option" cli --stage a --model openai/gpt-6-luna
run "no --ceiling option" cli --stage a --ceiling 50
run "no --reference option" cli --stage a --reference shadcn-v3
run "no --prompt option" cli --stage a --prompt hello
run "six repetitions" cli --stage a --repetitions 6
run "zero repetitions" cli --stage a --repetitions 0
run "paid without arm" cli --stage a --paid
run "paid and stub together" cli --stage a --arm H0 --paid --stub
run "paid, nothing else" cli --stage a --arm H0 --paid --out "$W/paid-out"
run "paid, authorization only (no token)" cli --stage a --arm H0 --paid --authorization "$AUTH/a-ok.json" --out "$W/paid-out"
ENVV=(PILOT_ACCESS_TOKEN=$TOKEN)
run "paid, token only (no authorization)" cli --stage a --arm H0 --paid --out "$W/paid-out"
run "paid, authorization of the other stage" cli --stage a --arm H0 --paid --authorization "$AUTH/b.json" --out "$W/paid-out"
run "paid, ceiling above the stage's" cli --stage a --arm H0 --paid --authorization "$AUTH/a-over.json" --out "$W/paid-out"
run "paid, no record" cli --stage a --arm H0 --paid --authorization "$AUTH/a-norecord.json" --out "$W/paid-out"
run "paid, ceiling as a string" cli --stage a --arm H0 --paid --authorization "$AUTH/a-string.json" --out "$W/paid-out"
run "paid, authorization not JSON" cli --stage a --arm H0 --paid --authorization "$AUTH/bad.json" --out "$W/paid-out"
run "paid, authorization file missing" cli --stage a --arm H0 --paid --authorization "$AUTH/none.json" --out "$W/paid-out"
run "paid, another host (production)" cli --stage a --arm H0 --paid --authorization "$AUTH/a-ok.json" --base https://composer.aesthetic-function.com --out "$W/paid-out"
run "paid, another host (localhost)" cli --stage a --arm H0 --paid --authorization "$AUTH/a-ok.json" --base http://127.0.0.1:9 --out "$W/paid-out"
ENVV=(PILOT_ACCESS_TOKEN=not-a-token)
run "paid, malformed token" cli --stage a --arm H0 --paid --authorization "$AUTH/a-ok.json" --out "$W/paid-out"
ENVV=(PILOT_ACCESS_TOKEN=$TOKEN)
mkdir -p "$W/paid-stop/stage-a"; touch "$W/paid-stop/stage-a/STOP"
run "paid, everything given, STOP file present" cli --stage a --arm H0 --paid --authorization "$AUTH/a-ok.json" --out "$W/paid-stop"
echo; echo "### network attempts by every command above (must be empty)"; cat "$NETLOG"; echo "(end of list: $(wc -l < "$NETLOG") attempts)"
: > "$NETLOG"
run "POSITIVE CONTROL of the sentinel: everything given, so the pilot's /api/models is asked first; the sentinel refuses it" cli --stage a --arm H0 --paid --authorization "$AUTH/a-ok.json" --out "$W/paid-out"
echo; echo "### network attempts by the control (the sentinel refused each; nothing left this machine)"; cat "$NETLOG"
echo; echo "### what the refused commands left on disk under the paid output directory"; find "$W/paid-out" "$W/paid-stop" -type f 2>/dev/null
