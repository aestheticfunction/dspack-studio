# sum.py <routes.jsonl>...: by route and size, places pressed, how many share a place with the acting button, sideways px, and the closest pair (left right top bottom).
import json,sys
for f in sys.argv[1:]:
    for x in sorted(map(json.loads,open(f)),key=lambda x:(x["route"],x["what"],int(x["size"].split("x")[0]),x["size"])):
        c=x["closest"] or {}
        print(f"{x['v']:6}{x['route']:18}{x['what']:9}{x['size']:10} places {x['places']:3} share {x['share']:3}  sideways {x['dx'][0] if x['places'] else '-':>8}  closest: pressed {c.get('o')} acting {c.get('d')}")
