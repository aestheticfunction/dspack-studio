import hashlib, os, sys, re
def idx(root):
    out = {}
    for d, _, fs in os.walk(root):
        for f in fs:
            p = os.path.join(d, f); out[os.path.relpath(p, root)] = hashlib.sha256(open(p, 'rb').read()).hexdigest()
    return out
a, b = idx(sys.argv[1]), idx(sys.argv[2])
same = [k for k in a if k in b and a[k] == b[k]]
diff = [k for k in a if k in b and a[k] != b[k]]
onlya = [k for k in a if k not in b]; onlyb = [k for k in b if k not in a]
bh = {v: k for k, v in b.items()}
renamed = [(k, bh[a[k]]) for k in onlya if a[k] in bh]
print(f"files {len(a)} vs {len(b)}; identical same path {len(same)}; differ {diff}; renamed-identical {len(renamed)}; only-a {[k for k in onlya if a[k] not in bh]}; only-b {[k for k in onlyb if b[k] not in set(a.values())]}")
for k in diff:
    x = open(os.path.join(sys.argv[1], k), 'rb').read(); y = open(os.path.join(sys.argv[2], k), 'rb').read()
    print("  ", k, len(x), len(y))
# css
for root in sys.argv[1:3]:
    css = [k for k in idx(root) if k.endswith('.css')]
    print("  css", [(k, os.path.getsize(os.path.join(root, k))) for k in css])
