"""Public Composer before against after, every difference explained. GET only. Usage: python3 -I compare.py versions <old id> <new id> | files <before dir> <after dir> <before log> <after log>"""
import json, os, re, subprocess, sys
A = "https://api.cloudflare.com/client/v4"
def get(p): return json.loads(subprocess.run(["curl", "-s", "--retry", "2", A + p], capture_output=True, text=True).stdout)["result"]
def flat(v, at=""):
    if isinstance(v, dict): return {k2: x for k, w in v.items() for k2, x in flat(w, f"{at}.{k}").items()}
    if isinstance(v, list): return {k2: x for i, w in enumerate(v) for k2, x in flat(w, f"{at}[{i}]").items()}
    return {at: v}
if sys.argv[1] == "versions":
    acc = get("/accounts")[0]["id"]
    a, b = (flat(get(f"/accounts/{acc}/workers/scripts/dspack-studio-composer/versions/{v}")) for v in sys.argv[2:4])
    print(f"public Composer's version {sys.argv[2][:8]} against {sys.argv[3][:8]}, every field: {len(a)} and {len(b)}")
    for k in sorted(a.keys() | b.keys()):
        if a.get(k) != b.get(k): print("  ", k, "author's address, not shown" if "email" in k or "author" in k else f"{a.get(k)!r} -> {b.get(k)!r}")
    print("the Worker's code (etag), the same:", [a[k] == b.get(k) for k in a if k.endswith("etag")])
else:
    da, db = sys.argv[2:4]; ids = [re.search(r"production build id (\S+)", open(f).read()).group(1) for f in sys.argv[4:6]]
    read = lambda d, i: {os.path.relpath(os.path.join(r, f), d).replace(i, "<build>"): open(os.path.join(r, f), "rb").read().replace(i.encode(), b"<build>") for r, _, fs in os.walk(d) for f in fs}
    a, b = read(da, ids[0]), read(db, ids[1])
    print(f"public Composer's served files, each with its build id written the same\nfiles: {len(a)} and {len(b)}; the same names: {a.keys() == b.keys()}; byte-identical: {sum(a[k] == b.get(k) for k in a)}")
    key = re.compile(rb'\$1\\*",\\*"([A-Za-z0-9_-]{21})\\*"')
    for k in sorted(k for k in a if a[k] != b.get(k)):
        ka, kb = set(key.findall(a[k])), set(key.findall(b[k])); x, y = a[k], b[k]
        for m in ka: x = x.replace(m, b"<key>")
        for m in kb: y = y.replace(m, b"<key>")
        print(f"   {k}: {len(ka)} and {len(kb)} key that Next.js draws for the page at every build; with it written the same, byte-identical: {x == y}")
