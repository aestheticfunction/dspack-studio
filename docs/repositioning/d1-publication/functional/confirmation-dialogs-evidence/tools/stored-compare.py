"""stored-compare.py <main.jsonl> <here.jsonl>: what each control's act left in the browser's storage, entry by entry"""
import json, sys
a, b = ({(r['name'], r['a2ui']): r for r in map(json.loads, open(f))} for f in sys.argv[1:3])
assert a.keys() == b.keys(), a.keys() ^ b.keys()
for k in a:
    d = [x for x in set(a[k]['each']) | set(b[k]['each']) if a[k]['each'].get(x) != b[k]['each'].get(x)]
    print(f"{k[0]:<26} A2UI {k[1]}  {a[k]['entries']} entries, {a[k]['bytes']} characters at main; {b[k]['entries']}, {b[k]['bytes']} here: {'the same' if a[k]['sha256'] == b[k]['sha256'] else 'DIFFERENT ' + str(d)}")
