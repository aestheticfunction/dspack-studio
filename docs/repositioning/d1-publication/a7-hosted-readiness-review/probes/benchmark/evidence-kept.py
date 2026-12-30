"""What the raw evidence of a synthetic stage keeps for each build (EVALUATION-PLAN.md section 4 and precondition 2).
Usage: python3 -I evidence-kept.py <stage dir>"""
import json, sys, os, collections
d = sys.argv[1]
L = [json.loads(l) for l in open(os.path.join(d, "builds.jsonl"))]
B = [l for l in L if l["kind"] == "build"]
print("lines:", dict(collections.Counter(l["kind"] for l in L)), "| every line says synthetic:", all(l.get("synthetic") is True for l in L if l["kind"] in ("build", "journey", "invocation")))
failed_first = [b for b in B if b["attempts"] and not b["attempts"][0]["passed"]]
print("builds whose first attempt failed:", len(failed_first))
print("  each names what refused it (gate, and a rule code where S3):", all(a["failures"] and all("gate" in f and f.get("message") for f in a["failures"]) for b in failed_first for a in b["attempts"] if not a["passed"]))
print("  each failed attempt that had another after it keeps the repair message it was given:", all(("repair" in a) == (i < len(b["attempts"]) - 1) for b in failed_first for i, a in enumerate(b["attempts"]) if not a["passed"]))
ex = next(b for b in failed_first if any(f.get("rule") for f in b["attempts"][0]["failures"]))
print("  example:", ex["build"], json.dumps(ex["attempts"][0]["failures"][0])[:260]); print("  its repair message begins:", repr(ex["attempts"][0].get("repair", "")[:160]))
print("  gates and rules seen:", dict(collections.Counter((f["gate"], f.get("rule", "(no code)")) for b in failed_first for f in b["attempts"][0]["failures"])))
valid = [b for b in B if b["valid"]]
print("valid builds:", len(valid), "| each has both A2UI versions checked:", all({v["version"] for v in b["emission"]["versions"]} >= {"0.9.1", "1.0"} and b.get("emission10", {}).get("version") == "1.0" for b in valid), "| 1.0 as instances:", all(b["emission10"].get("instancesGated") for b in valid))
calls = [c for b in B for c in b["record"]["calls"]] + [c for l in L if l["kind"] == "journey" for c in l["calls"]]
prov = [c for c in calls if c.get("source") != "none"]
print("provider calls:", len(prov), "| each names its model, both token counts and a duration:", all(all(k in c for k in ("model", "inputTokens", "outputTokens", "durationMs")) for c in prov), "| outcomes:", dict(collections.Counter(c["outcome"] for c in prov)))
print("every build has its cost (usd):", all(isinstance(b.get("usd"), (int, float)) for b in B), "| kept surface for every valid build:", all(b["record"].get("surface") is not None for b in valid), "| timings:", all("timings" in b["record"] for b in valid))
print("S5:", dict(collections.Counter((b["outcome"], b.get("missingCapability")) for b in B if b["task"] == "S5")))
inv = [l for l in L if l["kind"] == "invocation"]
print("invocations:", [(i["arm"], i["model"], i["ceilingUsd"], sorted(i["code"].keys())) for i in inv])
m = json.load(open(os.path.join(d, "manifest.json")))
print("manifest keeps the three refinement messages as sent:", [t["message"] for t in m["tasks"] if t["kind"] == "refinement"], "| served models:", m["servedModels"])
led = [json.loads(l) for l in open(os.path.join(d, "requests.jsonl"))]
res = [l for l in led if "usd" in l]; fin = [l for l in led if "adjust" in l]
print(f"ledger: {len(res)} reservations made before sending, {len(fin)} settlements; net {sum(l.get('usd',0)+l.get('adjust',0) for l in led):.6f} USD; evidence total {sum(l['usd'] for l in L if l['kind'] in ('build','journey')):.6f} USD")
print("every reservation is written before its settlement:", all(next(i for i, l in enumerate(led) if l["request"] == f["request"] and "usd" in l) < led.index(f) for f in fin))
