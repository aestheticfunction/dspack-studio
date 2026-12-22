import json,sys
for f in sys.argv[1:]:
    rows=[json.loads(l) for l in open(f)]; order={}
    for o in sorted(rows,key=lambda o:(o['p'],o['v'],o['size'])):
        if o['p']=='A': print('A',o['v'],o['size'],'padding',o['pad'],'| Shift+Tab onto the tab moves the panel by',o['tabFocusMovesPanelBy'],'| a section reached from elsewhere stands',o['statesSectionBelowTabsBy'],'px below the tabs'); continue
        for k,x in o['out'].items(): print(o['p'],o['v'],o['size'].ljust(9),k.ljust(20),f"places {x['places']:3d}, SHARED {x['shared']:3d}, widest {x['widest']:6.1f} px; sideways apart {x['dx']}")
