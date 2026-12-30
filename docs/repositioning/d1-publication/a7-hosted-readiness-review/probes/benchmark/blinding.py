"""What the rater's folder (stage-?/usefulness/) holds, read for anything that says which arm, model, repetition or build
a screen is. Usage: python3 -I blinding.py <stage dir>. Reads the key only to test the folder against it."""
import json, re, sys, os, collections, itertools
d = sys.argv[1]; folder = os.path.join(d, "usefulness")
print("files handed to the rater:", sorted(os.listdir(folder)))
print("mtimes (whole seconds) distinct:", len({int(os.stat(os.path.join(folder, f)).st_mtime) for f in os.listdir(folder)}))
raw = open(os.path.join(folder, "cases.js"), encoding="utf8").read()
assert raw.startswith("window.SHEET=") and raw.rstrip().endswith(";")
sheet = json.loads(raw[len("window.SHEET="):].rstrip().rstrip(";"))
print("top-level keys of cases.js:", sorted(sheet.keys()), "| sheet id", sheet["sheet"], "| synthetic", sheet["synthetic"], "| designSystem", sheet["designSystem"])
cases = sheet["cases"]
print("cases:", len(cases), "| keys used by any case:", sorted({k for c in cases for k in c}))
key = json.load(open(os.path.join(d, "usefulness-key.json")))
codes = key["codes"]
print("key sheet id equals the folder's:", key["sheet"] == sheet["sheet"], "| codes in key:", len(codes), "| every case code in key:", all(c["code"] in codes for c in cases), "| unique codes:", len({c["code"] for c in cases}) == len(cases))
# 1. Identity strings anywhere in the per-case data (everything but the catalog, which is the design system's own).
percase = json.dumps(cases)
pats = {"arm id (H0/H1/H2 as a word)": r"\bH[0-2]\b", "build id (H1/3/S2)": r"H[0-2]/\d/[SRJ]\d", "model or vendor name": r"(?i)haiku|sonnet|claude|anthropic|openai|gpt", "repetition": r"(?i)repetition", "task id as a word": r"\b(S[1-5]|R[1-3]|J1)\b", "timestamp": r"20\d\d-\d\d-\d\dT", "cost or tokens": r"(?i)\busd\b|tokens|nanos", "served/provider": r"(?i)served|provider|pilot"}
for name, p in pats.items():
    hits = re.findall(p, percase)
    print(f"  per-case data, {name}: {len(hits)} hits", (collections.Counter(hits).most_common(4) if hits else ""))
cat = json.dumps(sheet.get("catalog"))
for name, p in pats.items():
    hits = re.findall(p, cat)
    if hits: print(f"  catalog, {name}: {len(hits)} hits", collections.Counter(hits).most_common(4))
for f in ("index.html", "sheet.css", "sheet.js"):
    t = open(os.path.join(folder, f), encoding="utf8", errors="replace").read()
    for name in ("build id (H1/3/S2)", "model or vendor name", "arm id (H0/H1/H2 as a word)"):
        hits = re.findall(pats[name], t)
        print(f"  {f}, {name}: {len(hits)} hits", collections.Counter(hits).most_common(5) if hits else "")
# 2. Does the order or the code say the arm? (With the key, which the rater does not have.)
arms = [codes[c["code"]]["arm"] for c in cases]
runs = [len(list(g)) for _, g in itertools.groupby(arms)]
print("order: arms along the sheet (first 40):", "".join(a[1] for a in arms[:40]), "| longest run of one arm:", max(runs), "| arms:", dict(collections.Counter(arms)))
reps = [int(codes[c["code"]]["build"].split("/")[1]) for c in cases]
print("order: repetitions along the sheet (first 40):", "".join(map(str, reps[:40])))
keyorder = list(codes.keys()); sheetorder = [c["code"] for c in cases]
print("the sheet's order equals the key's (build) order:", keyorder == sheetorder, "| codes sorted alphabetically give the build order:", sorted(keyorder) == keyorder)
alphabet = set("ABCDEFGHJKMNPQRTUVWXY346789")
print("codes are 4 characters of the alphabet:", all(len(c) == 4 and set(c) <= alphabet for c in keyorder))
by = collections.defaultdict(list)
for c in keyorder: by[codes[c]["arm"]].append(c)
for i in range(4):
    print(f"  code character {i+1} by arm:", {a: "".join(sorted(collections.Counter(c[i] for c in cs).keys())) for a, cs in by.items()})
# 3. Identical content across arms (the stub answers every arm alike), so content cannot tell the arms apart here.
def norm(c): return json.dumps({k: c[k] for k in c if k != "code"}, sort_keys=True)
groups = collections.defaultdict(set)
for c in cases: groups[norm(c)].add(codes[c["code"]]["arm"])
print("distinct case contents:", len(groups), "| contents that occur under one arm only:", sum(1 for v in groups.values() if len(v) == 1))
print("tasks on the sheet:", dict(collections.Counter(codes[c["code"]]["task"] for c in cases)), "| S5 on the sheet:", sum(1 for c in cases if codes[c["code"]]["task"] == "S5"))
print("asks:", dict(collections.Counter(tuple(c["asks"]) for c in cases)))
print("ids inside the drawn screens that differ between copies of one task (surface ids etc.):")
ids = collections.defaultdict(set)
for c in cases:
    for m in re.findall(r'"(surfaceId|id|name)": "([^"]{1,60})"', json.dumps(c["screen"])): ids[m[0]].add(m[1])
for k, v in ids.items(): print(f"  {k}: {len(v)} distinct, e.g. {sorted(v)[:6]}")
