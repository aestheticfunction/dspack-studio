"""Production's served files against a recorded SHA-256 list (read-only GETs, the record's own request headers).
Usage: python3 -I prod-compare.py <recorded sha256 list> <base url> <dest dir>
index.html and 404.html are fetched by their page addresses (/ and /404); every other name by its own path."""
import hashlib, os, ssl, sys, urllib.request, datetime
rec, base, dest = sys.argv[1], sys.argv[2].rstrip('/'), sys.argv[3]
ctx = ssl.create_default_context(cafile='/root/.ccr/ca-bundle.crt')
def get(path):
    req = urllib.request.Request(base + path, headers={'User-Agent': 'Mozilla/5.0 closure-check', 'Accept': 'text/html,*/*'})
    try:
        r = urllib.request.urlopen(req, context=ctx, timeout=30); return r.status, r.read()
    except urllib.error.HTTPError as e: return e.code, b''
print('checked (UTC):', datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), '| base', base)
same = n = 0
for line in open(rec):
    if not line.strip(): continue
    h, name = line.split(None, 1); name = name.strip(); rel = name[2:] if name.startswith('./') else name
    url = {'index.html': '/', '404.html': '/404'}.get(rel, '/' + rel)
    s, b = get(url); n += 1
    p = os.path.join(dest, rel); os.makedirs(os.path.dirname(p) or '.', exist_ok=True); open(p, 'wb').write(b)
    got = hashlib.sha256(b).hexdigest(); ok = (s == 200 and got == h); same += ok
    print(('same   ' if ok else 'DIFFERS'), s, len(b), got[:16], url)
print(f'byte-identical to the record: {same} of {n}')
