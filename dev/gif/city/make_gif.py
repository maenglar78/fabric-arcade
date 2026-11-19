"""Assembla i frame dell'animazione City Builder in una GIF per i social.

Uso:
    python dev/gif/city/make_gif.py
Output:
    dev/gif/city/city.gif
    marketing/gif/city-builder.gif
"""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
FRAMES = sorted((HERE / "frames").glob("f*.png"))
if not FRAMES:
    raise SystemExit("Nessun frame in dev/gif/city/frames/ (esegui prima capture.py)")

OUT_DEV = HERE / "city.gif"
OUT_MK = ROOT / "marketing" / "gif" / "city-builder.gif"

TARGET = 460          # GIF quadrata per il feed LinkedIn
FRAME_MS = 115        # ~8.7 fps
LOOP = 0

imgs = []
for fp in FRAMES:
    im = Image.open(fp).convert("RGB")
    side = min(im.width, im.height)
    im = im.crop((0, 0, side, side)).resize((TARGET, TARGET), Image.LANCZOS)
    im = im.quantize(colors=96, method=Image.MEDIANCUT, dither=Image.FLOYDSTEINBERG)
    imgs.append(im)

OUT_MK.parent.mkdir(parents=True, exist_ok=True)
kw = dict(save_all=True, append_images=imgs[1:], duration=FRAME_MS,
          loop=LOOP, optimize=True)
imgs[0].save(OUT_DEV, **kw)
imgs[0].save(OUT_MK, **kw)

for p in (OUT_DEV, OUT_MK):
    print(f"OK -> {p}  ({p.stat().st_size/1024:.0f} KB, {len(imgs)} frame, {TARGET}px, {1000/FRAME_MS:.1f} fps)")
