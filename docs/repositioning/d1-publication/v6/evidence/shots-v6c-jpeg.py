"""V6c's screens, as the record keeps them: each PNG from shots-v6c*.cjs at one CSS pixel per pixel (the 2x captures
of shots-v6c-extra.cjs halved, the 1x ones kept), JPEG quality 82, as V5's shots-v5-jpeg.py does.
Usage: python3 shots-v6c-jpeg.py <png folder> <jpeg folder>. The CSS width is the file name's width field."""
import os, re, sys
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
for name in sorted(os.listdir(src)):
    if not name.endswith(".png"):
        continue
    css = int(re.search(r"-(\d{3,4})(?:-|\.)", name).group(1))
    with Image.open(os.path.join(src, name)) as im:
        im = im.convert("RGB")
        if im.width > css:
            im = im.resize((css, im.height * css // im.width), Image.LANCZOS)
        im.save(os.path.join(dst, name[:-4] + ".jpg"), "JPEG", quality=82, optimize=True)
        print(name[:-4] + ".jpg", im.size)
