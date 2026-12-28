"""The bounding box of what differs between two screen captures, with one rectangle left out of the comparison.
   diffbox.py a.png b.png [mx my mw mh] -> "x y w h", or "none"."""
import sys
from PIL import Image, ImageChops, ImageDraw

a, b = (Image.open(p).convert("RGB") for p in sys.argv[1:3])
diff = ImageChops.difference(a, b).convert("L").point(lambda v: 255 if v > 8 else 0)
if len(sys.argv) >= 7:
    mx, my, mw, mh = (int(float(v)) for v in sys.argv[3:7])
    ImageDraw.Draw(diff).rectangle([mx, my, mx + mw, my + mh], fill=0)
box = diff.getbbox()
print("none" if not box else f"{box[0]} {box[1]} {box[2]-box[0]} {box[3]-box[1]}")
