"""Whether anything ran the pilot's Worker or its ledger in a time. One read-only analytics query (GraphQL is asked by POST and changes nothing). Usage: python3 -I reached.py <from> <to>"""
import json, subprocess, sys
A = "https://api.cloudflare.com/client/v4"; a, b = sys.argv[1:3]
def curl(*x): return json.loads(subprocess.run(["curl", "-s", "--retry", "2", *x], capture_output=True, text=True).stdout)
acc = curl(A + "/accounts")["result"][0]["id"]
ns = next(n["id"] for n in curl(f"{A}/accounts/{acc}/workers/durable_objects/namespaces")["result"] if n["name"].endswith("PilotLedger"))
q = """query($acc:String!,$a:Time!,$b:Time!,$ns:String!,$s:String!){viewer{accounts(filter:{accountTag:$acc}){
 worker:workersInvocationsAdaptive(limit:10,filter:{scriptName:$s,datetime_geq:$a,datetime_leq:$b}){sum{requests}}
 ledger:durableObjectsInvocationsAdaptiveGroups(limit:10,filter:{namespaceId:$ns,datetime_geq:$a,datetime_leq:$b}){sum{requests}}
 control:workersInvocationsAdaptive(limit:10,filter:{scriptName:"dspack-studio-composer",datetime_geq:$a,datetime_leq:$b}){sum{requests}}}}}"""
r = curl("-X", "POST", A + "/graphql", "-H", "content-type: application/json", "--data", json.dumps({"query": q, "variables": {"acc": acc, "ns": ns, "a": a, "b": b, "s": "dspack-studio-composer-pilot"}}))
if r.get("errors"): print("not readable:", [str(e.get("message"))[:160] for e in r["errors"]]); sys.exit(1)
x = r["data"]["viewer"]["accounts"][0]
for k, what in (("worker", "the pilot's Worker"), ("ledger", "the pilot's ledger"), ("control", "for comparison, public Composer's Worker, which this closure asked itself")):
    print(f"{a} to {b}: requests that ran {what}: {sum(g['sum']['requests'] for g in x[k])}")
