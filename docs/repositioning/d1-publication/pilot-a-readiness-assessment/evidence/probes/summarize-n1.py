#!/usr/bin/env python3
"""One line for each RR-N1 probe row: what was chosen, what the field showed, what the stored draft held."""
import json, sys
for path in sys.argv[1:]:
    rows = [json.loads(l) for l in open(path)]
    print(f"== {rows[0]['build']}  ({len(rows)} rows)")
    for r in sorted(rows, key=lambda r: (r['p'], r['where'], r['project'])):
        head = f"{r['p']} {r['where']:<15} {r['project']:<8}"
        kept = lambda x: 'kept' if x.get('chosen', x.get('shown')) == x['stored'] and x['shown'] == x['stored'] else 'NOT kept'
        if r['p'] == 'N1a':
            print(head, f"select quiet: shown={r['select']['shown']!r} stored={r['select']['stored']!r} ({'kept' if r['select']['stored']=='quiet' else 'NOT kept'});",
                  f"change to calm: stored={r['change']['stored']!r} ({'kept' if r['change']['stored']=='calm' else 'NOT kept'});",
                  f"clear: stored={r['clear']['stored']!r} ({'kept' if r['clear']['stored'] is None else 'NOT kept'});",
                  f"arrow key: stored={r['keyboard']['stored']!r};",
                  f"beside it: name {'kept' if r['title']['stored']==r['title']['typed'] else 'NOT kept'}, expectation {'kept' if r['expectation']['stored']=='refused' and r['expectationBack']['stored']=='ok' else 'NOT kept'}")
        elif r['p'] == 'N1b':
            print(head, f"{len(r['rules'])} rules; default={r['first']['stored']!r};",
                  f"mouse last: stored={r['mouse']['stored']!r} ({'kept' if r['mouse']['stored']==r['mouse']['chosen'] else 'NOT kept'});",
                  f"mouse middle: ({'kept' if r['mouse2']['stored']==r['mouse2']['chosen'] else 'NOT kept'});",
                  f"arrow keys: shown={r['keyboard']['shown']!r} stored={r['keyboard']['stored']!r} ({'kept' if r['keyboard']['shown']==r['keyboard']['stored'] and r['keyboard']['stored']!=r['mouse2']['stored'] else 'NOT kept' if r['keyboard']['stored']==r['first']['stored'] else 'see row'})")
        elif r['where'] == 'sample-astryx':
            print(head, f"expected first: {r['expectedFirst']};", f"check 1: {r['checks1']['words']!r};",
                  f"rule chosen as the words say: stored={r['chosen']['stored']!r} ({'kept' if r['chosen']['stored']==r['chosen']['chosen'] else 'NOT kept'});",
                  f"check 2 (rerun={r['checks2']['rerun']}): {r['checks2']['words']!r}, approve offered={r['checks2']['approve']};",
                  f"after shown-then-refused: stored={r['afterToggle']['stored']!r};", f"check 3: {r['checks3']['words']!r}, approve offered={r['checks3']['approve']}")
        else:
            print(head, f"states {[s['id'] for s in r['states']]};", f"asked for start: stored={r['askedForStart']['stored']!r};",
                  f"checks: {r['checks']['words']!r}, approve offered={r['checks']['approve']};", f"row: {r['checkRow'][:90]!r}")
