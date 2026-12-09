import sys,os,hashlib,re
a,b=sys.argv[1],sys.argv[2]
def walk(r):
    o={}
    for d,_,fs in os.walk(r):
        for f in fs:
            p=os.path.join(d,f); o[os.path.relpath(p,r)]=open(p,'rb').read()
    return o
A,B=walk(a),walk(b)
same=[k for k in A if k in B and A[k]==B[k]]
hb={hashlib.sha256(v).hexdigest():k for k,v in B.items()}
ren=[(k,hb[hashlib.sha256(v).hexdigest()]) for k,v in A.items() if k not in same and hashlib.sha256(v).hexdigest() in hb]
onlyA=[k for k in A if k not in B and k not in [r[0] for r in ren]]; onlyB=[k for k in B if k not in A and k not in [r[1] for r in ren]]
diff=[k for k in A if k in B and A[k]!=B[k]]
print(f'files {len(A)} vs {len(B)} | identical by path {len(same)} | identical under another name {len(ren)} | differ at same path {len(diff)} | only in first {len(onlyA)} | only in second {len(onlyB)}')
for k in diff: print('  differs:',k,len(A[k]),'->',len(B[k]))
for k in onlyA: print('  only first:',k,len(A[k]))
for k in onlyB: print('  only second:',k,len(B[k]))
