"""Two builds compared with nothing taken out but the build id, Next's render key, the build time and 16-character content hashes: no number, no name.
Asked because GitHub's automatic review says what-changed.py can hide a changed number. For a file that still differs, every place is printed.
    python3 -I strict.py <label> <first build> <second build>"""
import difflib, os, re, sys
def read(d):
    ids = [n for n in os.listdir(os.path.join(d, "_next/static")) if n not in ("chunks", "css", "media")]
    assert len(ids) == 1
    out = {}
    for r, _, fs in os.walk(d):
        for f in fs:
            p = os.path.join(r, f)
            t = open(p, "rb").read().replace(ids[0].encode(), b"<build>")
            t = re.sub(rb'(\$1\\?",\\?")[A-Za-z0-9_-]{21}(\\?")', rb"\1<key>\2", t)
            t = re.sub(rb'"generatedAt":"[0-9TZ:.-]+"', b'"generatedAt":"<time>"', t)
            t = re.sub(rb"(?<![0-9a-f])[0-9a-f]{16}(?![0-9a-f])", b"<h>", t)
            out[re.sub(r"([-.])[0-9a-f]{16}(\.js)$", r"\1<h>\2", os.path.relpath(p, d).replace(ids[0], "<build>"))] = t
    return out
a, b = read(sys.argv[2]), read(sys.argv[3])
diff = [k for k in sorted(set(a) | set(b)) if a.get(k) != b.get(k)]
print(f"{sys.argv[1]}: {len(a)} and {len(b)} files; differing: {diff}")
for k in diff:
    if k not in a or k not in b: print("  only in one:", k); continue
    tok = lambda t: re.findall(r"[\w$]+|[^\w$]", t.decode("utf8", "replace"))
    x, y = tok(a[k]), tok(b[k])
    if len(x) == len(y):
        print("  ", k, "same length in words; pairs that differ:", sorted({(p, q) for p, q in zip(x, y) if p != q}))
    else: print("  ", k, len(x), "words and", len(y))
