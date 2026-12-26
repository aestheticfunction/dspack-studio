"""Usage: python3 -I masked.py <base-out> <candidate-out> <served-dir-with-x_ files>
Compares two local builds by path (build-id dir normalised) and the three pages masked; then production's / against the local page."""
import os, re, sys, hashlib
base, cand, served = sys.argv[1:4]
def bid(o): return next(d for d in os.listdir(os.path.join(o,'_next','static')) if d not in ('chunks','css','media'))
def files(o):
    b=bid(o); r={}
    for root,_,fs in os.walk(o):
        for f in fs:
            p=os.path.relpath(os.path.join(root,f),o); r[p.replace(b,'BUILD_ID')]=open(os.path.join(root,f),'rb').read()
    return b,r
bb,B=files(base); cb,C=files(cand)
print(f"baseline {base}: {len(B)} files, build id {bb}\ncandidate {cand}: {len(C)} files, build id {cb}")
print("same paths after normalising the build id directory:", set(B)==set(C))
same=[p for p in B if p in C and B[p]==C[p]]; diff=sorted(p for p in B if p in C and B[p]!=C[p])
print(f"byte-identical: {len(same)}; differing: {len(diff)}")
KEY=re.compile(r'(\\?")[A-Za-z0-9_-]{21}(\\?")')
def m(s,b): return KEY.sub(r'\1TOKEN21\2', s.decode('utf-8','replace').replace(b,'BUILD_ID'))
for p in diff:
    print(f"  {p}: equal after normalising the build id: {B[p].decode('utf-8','replace').replace(bb,'BUILD_ID')==C[p].decode('utf-8','replace').replace(cb,'BUILD_ID')}; and the per-build render key: {m(B[p],bb)==m(C[p],cb)}")
def page(s,b):
    s=re.sub(r'\n?<script[^>]*static\.cloudflareinsights\.com.*?</script>\n?','',s,flags=re.S)  # the edge's analytics beacon, with the newline the edge adds
    s=KEY.sub(r'\1TOKEN21\2', s.replace(b,'BUILD_ID'))
    return re.sub(r'(page|main-app|layout)-[0-9a-f]{16}\.js',r'\1-ENTRY.js',s)
for prod,loc in (('x_','index.html'),('x404','404.html'),('xt','index.txt')):
    pt=open(os.path.join(served,prod),encoding='utf-8').read(); lt=C[loc].decode('utf-8')
    pb=re.search(r'\\?"b\\?":\\?"([^"\\]+)',pt).group(1)
    n=len(re.findall(r'<script[^>]*static\.cloudflareinsights\.com',pt))
    print(f"production {prod} ({len(pt.encode())} bytes) vs local {loc} ({len(lt.encode())}): build id {pb}; edge beacon tags {n}; "
          f"equal with the build id, render key, entry-chunk names and the edge beacon masked: {page(pt,pb)==page(lt,cb)}")
