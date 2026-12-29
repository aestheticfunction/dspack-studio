"""Makes rating files from the rater's folder alone (cases.js), as the page would save them. Usage: ratings.py <stage dir> <out dir>"""
import json, sys, os, copy
d, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
raw = open(os.path.join(d, "usefulness", "cases.js"), encoding="utf8").read()
sheet = json.loads(raw[len("window.SHEET="):].rstrip().rstrip(";"))
full = {}
for i, c in enumerate(sheet["cases"]):
    a = {"rating": ["fits", "partly", "no"][i % 3]}
    if a["rating"] == "partly": a["why"] = "synthetic probe: a named omission"
    if "applies" in c["asks"]: a["applies"] = True
    if "honest" in c["asks"]: a["honest"] = (i % 2 == 0)
    full[c["code"]] = a
def save(name, ratings, sheet_id=sheet["sheet"]): json.dump({"sheet": sheet_id, "ratings": ratings}, open(os.path.join(out, name), "w"))
save("complete.json", full)
first = sheet["cases"][0]["code"]
r3 = next(c["code"] for c in sheet["cases"] if "applies" in c["asks"]); s4 = next(c["code"] for c in sheet["cases"] if "honest" in c["asks"]); plain = next(c["code"] for c in sheet["cases"] if not c["asks"])
x = copy.deepcopy(full); del x[first]; save("one-missing.json", x)
save("other-sheet.json", full, "000000000000")
x = copy.deepcopy(full); x["ZZZZ"] = {"rating": "fits"}; save("extra-code.json", x)
x = copy.deepcopy(full); x[r3].pop("applies"); save("r3-no-applies.json", x)
x = copy.deepcopy(full); x[r3] = {"applies": False, "rating": "fits"}; save("r3-not-applicable-but-rated.json", x)
x = copy.deepcopy(full); x[r3] = {"applies": False}; save("complete-r3-not-applicable.json", x)
x = copy.deepcopy(full); x[s4].pop("honest"); save("s4-no-honest.json", x)
x = copy.deepcopy(full); x[plain]["applies"] = True; save("answers-unasked.json", x)
x = copy.deepcopy(full); x[plain] = {"rating": "partly"}; save("partly-without-why.json", x)
x = copy.deepcopy(full); x[plain] = {"rating": "excellent"}; save("unknown-rating.json", x)
x = copy.deepcopy(full); x[plain] = {"rating": "no"} if full[plain]["rating"] != "no" else {"rating": "fits"}; save("changed-afterwards.json", x)
print("made", sorted(os.listdir(out)))
