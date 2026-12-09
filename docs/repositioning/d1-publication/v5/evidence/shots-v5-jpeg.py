"""V5's screens, as the record keeps them: each device-scale-2 PNG from shots-v5.mts at one CSS pixel per pixel, JPEG
quality 82. Usage: python3 shots-v5-jpeg.py <png folder> <jpeg folder>"""
import os, sys
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
for name in sorted(os.listdir(src)):
    if not name.endswith(".png"):
        continue
    with Image.open(os.path.join(src, name)) as im:
        half = im.convert("RGB").resize((im.width // 2, im.height // 2), Image.LANCZOS)
        half.save(os.path.join(dst, name[:-4] + ".jpg"), "JPEG", quality=82, optimize=True)
        print(name[:-4] + ".jpg", half.size)
