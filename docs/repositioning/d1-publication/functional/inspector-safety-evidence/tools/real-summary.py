import json,sys
for f in sys.argv[1:]:
    for o in sorted((json.loads(l) for l in open(f)),key=lambda o:(o['case'],o['v'],o['size'],o['how'])):
        print(o['v'],o['size'].ljust(9),o['case'].ljust(44),o['how'].ljust(5),str(o['gap']).rjust(4)+' ms',f"scrolls: {o['scroller']}, places {o['places']}, shared {o['shared']}, area {o.get('area')}",'->',o['result'])
