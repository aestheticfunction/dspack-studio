"""Every difference between two builds of the default artifact, accounted for. Usage: python3 -I account.py <first> <second>
Set aside, as given anew by every build: the build id, Next's render key, the time on the sample data. NOT set aside: file names and numbers.
Then: is each file of the second the first's, once the changed file names and the changed numbers are put back, one for one?"""
import os, re, sys
def read(d):
    i = next(n for n in os.listdir(d + "/_next/static") if n not in ("chunks", "css", "media")); out = {}
    for r, _, fs in os.walk(d):
        for f in fs:
            p = os.path.join(r, f); t = open(p, "rb").read().replace(i.encode(), b"<build>")
            t = re.sub(rb'(\$1\\?",\\?")[A-Za-z0-9_-]{21}(\\?")', rb"\1<key>\2", t); t = re.sub(rb'"generatedAt":"[0-9TZ:.-]+"', b'"generatedAt":"<time>"', t)
            out[os.path.relpath(p, d).replace(i, "<build>")] = t
    return out
a, b = read(sys.argv[1]), read(sys.argv[2])
print(len(a), "and", len(b), "files;", sum(map(len, a.values())), "and", sum(map(len, b.values())), "bytes, the build's own values set aside")
same = [k for k in a if a[k] == b.get(k)]; print("the same name and the same bytes:", len(same))
A, B = sorted(set(a) - set(b)), sorted(set(b) - set(a)); print("names only in the first:", A); print("names only in the second:", B)
print("the same name, other bytes:", sorted(k for k in a if k in b and a[k] != b[k]))
H = re.compile(rb"(?<![0-9a-f])[0-9a-f]{16}(?![0-9a-f])"); N = re.compile(rb"\d+")
def pairs(x, y):
    tok = re.compile(rb"[\w$]+|[^\w$]"); p, q = tok.findall(H.sub(b"<h>", x)), tok.findall(H.sub(b"<h>", y))
    return None if len(p) != len(q) else {(m, n) for m, n in zip(p, q) if m != n}
H16 = re.compile(r'[0-9a-f]{16}')
def stem(n): return re.sub(r"^(.*/)(\d+)(\.<h>)", r"\1<n>\3", re.sub(r"[0-9a-f]{16}", "<h>", n))
names = {}
for n in A:
    m = [k for k in B if H16.sub('<h>', k) == H16.sub('<h>', n)] or [k for k in B if stem(k) == stem(n)]; assert len(m) == 1, (n, m); names[n] = m[0]
numbers = set()
for k in a:
    j = names.get(k, k); d = pairs(a[k], b[j]); assert d is not None, ("another number of words", k)
    if d or k != j: print("  ", k, "->", j, "words that differ:", sorted((m.decode(), n.decode()) for m, n in d))
    numbers |= d
letters = {(m, n) for m, n in numbers if not N.fullmatch(m)}; numbers -= letters
assert all(len(m) == len(n) == 1 and (n, m) in letters for m, n in letters), "something other than a number or a pair of one-letter local names differs"
f = dict(numbers); assert len(f) == len(numbers) and len(set(f.values())) == len(f), "not one for one"
hashes = {}
for n, m in names.items(): hashes[re.search(r"[0-9a-f]{16}", n).group().encode()] = re.search(r"[0-9a-f]{16}", m).group().encode()
def put(t):
    t = H.sub(lambda m: hashes.get(m.group(), m.group()), t)
    return re.sub(rb"(?<![\w$.])\d+(?![\w$])", lambda m: f.get(m.group(), m.group()), t)
bad = []
for k in a:
    x, y = put(a[k]), b[names.get(k, k)]
    if x != y and pairs(x, y) - letters if pairs(x, y) is not None else True: bad.append(k)
    elif x != y: print("   but for those local names, the same bytes:", k)
print("one-letter local names given the other way round, in the loader only (see loader-names.txt):", sorted((m.decode(), n.decode()) for m, n in letters))
print("numbers, one for one:", {m.decode(): n.decode() for m, n in sorted(f.items())}); print("files not accounted for:", bad)
