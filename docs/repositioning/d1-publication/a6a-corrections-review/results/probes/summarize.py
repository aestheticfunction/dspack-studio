import json,sys
def m(x):
    if x is None: return 'None'
    n=x.get('notice')
    s=''
    if n: s+=f"notice[{'P4' if n['saysNotKept'] else 'ord'}] {n['top']}..{n['bottom']} ratio {n['ratioOnScreen']}"
    else: s+='no notice'
    s+=f" | scroll {x['scrollY']}/{x['maxScroll']}"
    if 'clickedAt' in x: s+=f" (clicked at {x['clickedAt']})"
    f=x.get('focus') or {}
    s+=f" | focus {f.get('testid') or f.get('tag')}{' IN NOTICE' if f.get('insideNotice') else ''} | SIV notice {x['scrollIntoViewOnNotice']} other {x['scrollIntoViewElsewhere']}"
    if x.get('importError'): s+=f" | error: {x['importError'][:50]}"
    if 'storage' in x:
        st=x['storage']; s+=f" | +{st['added']} ~{st['changed']} new={st['newProjects']} earlierSame={st['earlierEntriesByteIdentical']}"
    if 'storageIdentical' in x: s+=f" | storageIdentical {x['storageIdentical']}"
    return s
for path in sys.argv[1:]:
    d=json.load(open(path)); print('=====',d['build'],d['viewport'])
    a=d['sameFileTwice']
    for k in ['first','second','secondAfter1500ms','afterScrollingDownInBuild','third']: print(f" 1 {k}: {m(a[k])}")
    print('   visits', json.dumps(a['afterVisitingOtherViews']))
    print('   identities', a['identities'], 'earlier project records same', a['earlierProjectRecordsByteIdentical'], a['earlierProjectRecords'], 'leaks', a['leaks'])
    print('   calls', json.dumps(a['callsOnNotice'])[:600])
    b=d['twoFilesOneName']
    for k in ['first','second']: print(f" 2 {k}: {m(b[k])}")
    print('   identities', b['identities'], 'leaks', b['leaks'], 'refundStored', b['refundStored'])
    c=d['ordinaryAfterPopulated']
    for k in ['ordinaryAlone','populated','ordinary']: print(f" 3 {k}: {m(c[k])}")
    e=d['openingAnotherProject']
    print(f" 4 populated: {m(e['populated'])}"); print(f" 4 opened (clicked at {e['clickedAt']}): {m(e['opened'])} text={e['opened']['notice']['text'][:60] if e['opened']['notice'] else None} changed={e['storageChangedKeys']} added={e['storageAdded']}")
    f=d['nameContainsTheSentence']
    print(f" 5 first: {m(f['asFirstImport'])}"); print(f" 5 after populated: {m(f['afterAPopulatedImport']['ordinary'])}")
    g=d['refusedThenCancelled']
    for k in ['populated','refused','cancelled','nextPopulated']: print(f" 6 {k}: {m(g[k])}")
    h=d['byKeyboard']
    for k in ['first','second']: print(f" 7 {k}: {m(h[k])}")
    r=d['reload']
    for k in ['populated','afterReload','ordinaryAfterReload']: print(f" 8 {k}: {m(r[k])}")
    print('   stored names event:', r['anyStoredKeyOrValueNamesTheEvent'], 'sessionStorage', r['sessionStorageKeys'])
