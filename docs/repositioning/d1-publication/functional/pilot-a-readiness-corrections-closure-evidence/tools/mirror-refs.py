"""Is a mirror complete? Lists every /_next/static path any mirrored file names, and which of them the mirror lacks. Usage: python3 -I mirror-refs.py <mirror>
Asked because of GitHub's automatic comment on mirror.py: files named only by production's own pages are fetched last, and what they name is not followed."""
import os,re,sys
m=sys.argv[1]; have=set(); refs={}
for root,_,fs in os.walk(m):
    for f in fs:
        rel=os.path.relpath(os.path.join(root,f),m); have.add(rel)
        for r in re.findall(rb'(?:/_next/)?static/(?:chunks|css|media)/[A-Za-z0-9_./-]+\.(?:js|css|woff2)',open(os.path.join(root,f),'rb').read()):
            r=r.decode(); r=r.lstrip('/') if r.startswith('/_next/') else '_next/'+r; refs.setdefault(r,set()).add(rel)
        for r in re.findall(rb'url\(([^)]+\.woff2)\)',open(os.path.join(root,f),'rb').read()): 
            r=r.decode().strip('"\''); p=r.lstrip('/') if r.startswith('/') else os.path.normpath(os.path.join(os.path.dirname(rel),r)); refs.setdefault(p,set()).add(rel)
print('files mirrored:',len(have),'; static paths named in them:',len(refs)); miss=sorted(set(refs)-have); print('named but not mirrored:',len(miss)); [print('  ',r,'named in',sorted(refs[r])) for r in miss]
