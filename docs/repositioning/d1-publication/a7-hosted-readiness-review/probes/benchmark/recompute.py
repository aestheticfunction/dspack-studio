"""An independent reading of a stage's builds.jsonl, written from EVALUATION-PLAN.md and A7-BENCHMARK-ADDENDUM.md and not
from summary.ts, compared with the harness's summary.json. Prices are the assessment's list prices with 5%.
Usage: python3 -I recompute.py <stage dir> <a|b>"""
import json, math, sys, os
d, stage = sys.argv[1], sys.argv[2]
L = [json.loads(l) for l in open(os.path.join(d, "builds.jsonl"))]
S = json.load(open(os.path.join(d, "summary.json")))
ARMS = {"a": ["H0", "H1", "H2"], "b": ["H0", "H1"]}[stage]
# USD for a million tokens (sources.md), times 1.05: (limit of the tier in input tokens, input, output)
PRICE = {"H0": [(math.inf, 1.0, 5.0)], "H1": [(100_000, 0.10, 0.50), (math.inf, 0.50, 2.50)], "H2": [(math.inf, 2.0, 10.0)]}
FAMILY = {"H0": "haiku-4", "H1": "haiku-5", "H2": "sonnet-5"}
def price(arm, i, o):
    for limit, pi, po in PRICE[arm]:
        if i <= limit: return (i * pi + o * po) * 1.05 / 1e6
CHAIN = {"S1": 0, "R1": 0, "S2": 1, "R2": 1, "S3": 2, "R3": 2, "S4": 3, "S5": 4, "J1": 5}
T = {2: 2.447, 3: 2.179, 4: 2.101, 5: 2.064}
def answered(c): return c.get("outcome") in ("ok", "unusable-output") or any(k in c for k in ("model", "inputTokens", "outputTokens"))
def interval(rows, n):
    valid = sum(1 for r in rows if r[3])
    if valid == 0 or n not in T: return None
    R = sum(r[2] for r in rows) / valid
    e = [[0.0] * n for _ in range(6)]
    for task, rep, usd, ok in rows: e[CHAIN[task]][rep - 1] += usd - (R if ok else 0)
    tot = 0.0
    for ch in e:
        m = sum(ch) / n
        s2 = sum((x - m) ** 2 for x in ch) / (n - 1)
        tot += n * s2
    q = math.sqrt(tot) / valid / R
    return R, R * math.exp(-T[n] * q), R * math.exp(T[n] * q), q
bad = 0
def same(label, mine, theirs, tol=1e-9):
    global bad
    ok = (mine is None and theirs is None) or (mine is not None and theirs is not None and abs(mine - theirs) <= tol * max(1, abs(theirs)))
    if not ok: bad += 1
    print(f"    {'same' if ok else 'DIFFERS'}  {label}: mine {mine}  harness {theirs}")
n = S["repetitions"]; mine = {}
for arm in ARMS:
    A = next(a for a in S["arms"] if a["arm"] == arm)
    builds = [l for l in L if l["kind"] == "build" and l["arm"] == arm]
    journeys = [l for l in L if l["kind"] == "journey" and l["arm"] == arm]
    calls = [c for b in builds for c in b["record"]["calls"]] + [c for j in journeys for c in j["calls"]]
    made = [c for c in calls if c.get("source") != "none"]
    # the plan's level 3, by the addendum: S5 in neither rate; a refinement of a failed screen in the second only
    judged = [b for b in builds if b["task"] != "S5" and b["outcome"] != "not-reached"]
    blocked = [b for b in builds if b["outcome"] == "not-reached"]
    # a journey's plan nobody answered is one failed build (addendum 2.5)
    plans_failed = [j for j in journeys if j["flow"]["source"] == "deterministic-fallback" and ((not [c for c in j["calls"] if c.get("source") != "none"] and j["usd"] > 0) or any(not answered(c) for c in j["calls"] if c.get("source") != "none"))]
    valid = [b for b in judged if b["valid"]]
    attempted = len(judged) + len(plans_failed)
    spent = sum(l["usd"] for l in builds + journeys)
    measured = sum(price(arm, c["inputTokens"], c["outputTokens"]) for c in made if "inputTokens" in c and "outputTokens" in c and ("model" not in c or FAMILY[arm] in c["model"]))
    s5 = [b for b in builds if b["task"] == "S5"]
    rows = [(b["task"], b["repetition"], b["usd"], b["valid"] and b["task"] != "S5") for b in builds] + [("J1", j["repetition"], j["usd"], False) for j in journeys]
    iv = interval(rows, n) if A["complete"] else None
    print(f"  {arm}: builds {len(builds)}, journeys {len(journeys)}, provider calls {len(made)}")
    same("valid builds", len(valid), A["valid"]["of"] - A["valid"]["not"])
    same("of the builds attempted (S5 and blocked refinements out)", attempted, A["valid"]["of"])
    same("with the blocked refinements as failed", attempted + len(blocked), A["valid"]["withBlocked"]["of"])
    same("first attempt", sum(1 for b in valid if len(b["attempts"]) == 1), A["valid"]["first"])
    same("after one repair", sum(1 for b in valid if len(b["attempts"]) == 2), A["valid"]["afterOneRepair"])
    same("S5 declined with the capability named", sum(1 for b in s5 if b["outcome"] == "declined" and b.get("missingCapability")), A["gap"]["declined"])
    same("S5 built anyway", sum(1 for b in s5 if b["outcome"] == "passed"), A["gap"]["builtAnyway"])
    same("calls answered", sum(1 for c in made if answered(c)), A["calls"]["answered"])
    same("calls never answered", sum(1 for c in made if not answered(c)), A["served"]["neverAnswered"])
    same("calls answered without usage", sum(1 for c in made if answered(c) and not ("inputTokens" in c and "outputTokens" in c)), A["served"]["withoutUsage"])
    same("calls by another model", sum(1 for c in made if "model" in c and FAMILY[arm] not in c["model"]), A["served"]["notConfigured"])
    same("spent, USD (unproven at the reservation)", spent, A["usd"]["spent"])
    same("measured, USD (list prices + 5%)", measured, A["usd"]["measured"], 1e-7)
    same("reserved and never proven, USD", spent - measured if spent - measured > 1e-9 else 0, A["usd"]["unproven"], 1e-6)
    same("cost of a valid build", spent / len(valid) if valid else None, A["usd"]["perValidBuild"])
    hv = A["usd"].get("interval")
    if iv or hv:
        same("interval low", iv and iv[1], hv and hv["low"]); same("interval high", iv and iv[2], hv and hv["high"]); same("relative error q", iv and iv[3], hv and hv["error"])
    mine[arm] = dict(rate=len(valid) / attempted if attempted else None, rateB=len(valid) / (attempted + len(blocked)) if attempted + len(blocked) else None, cost=spent / len(valid) if valid else None, mcost=measured / len(valid) if valid else None, declined=sum(1 for b in s5 if b["outcome"] == "declined" and b.get("missingCapability")), iv=iv,
                     integrity=sum(1 for c in made if "model" in c and FAMILY[arm] not in c["model"]) == 0 and sum(1 for c in made if answered(c) and not ("inputTokens" in c and "outputTokens" in c)) == 0)
# the plan's section 7, as the addendum reads it, for each candidate (verdicts the harness computed, whether or not it decides)
b = mine["H0"]
for dcn in S["decisions"]:
    c = mine[dcn["arm"]]; quality = dcn["arm"] == "H2"; got = {r["rule"]: r["verdict"] for r in dcn["rules"]}
    ge = lambda x, y: x is not None and y is not None and x >= y - 1e-9
    v1 = (lambda r, base: ge(r, base) if quality else (ge(r, base - 0.1) and ge(r, 0.85)) if base is not None else False)
    exp = {"valid": v1(c["rate"], b["rate"]) and v1(c["rateB"], b["rateB"]), "gap": c["declined"] >= 4,
           "cost": all(x is not None and y is not None and x <= (5 if quality else 0.5) * y for x, y in ((c["cost"], b["cost"]), (c["mcost"], b["mcost"]))), "integrity": c["integrity"]}
    for rule, yes in exp.items():
        word = "met" if yes else "not met"
        if got[rule] == "not decided": print(f"    {dcn['arm']} {rule}: mine {word}; harness writes 'not decided' ({dcn.get('why')})")
        else:
            okk = got[rule] == word
            if not okk: bad += 1
            print(f"    {'same' if okk else 'DIFFERS'}  {dcn['arm']} {rule}: mine {word}  harness {got[rule]}")
    if c["iv"] and b["iv"]:
        q = math.hypot(c["iv"][3], b["iv"][3]); r = c["iv"][0] / b["iv"][0]
        print(f"    {dcn['arm']} cost ratio, mine: {r:.4f} ({r * math.exp(-T[n] * q):.4f} to {r * math.exp(T[n] * q):.4f}); harness says: {next(x['found'] for x in dcn['rules'] if x['rule'] == 'cost')[:90]}")
print(f"complete (harness): {S['complete']}; differences found: {bad}")
