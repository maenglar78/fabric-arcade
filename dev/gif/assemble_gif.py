"""Assembla i frame PNG catturati in una GIF ottimizzata per i social.

Uso:
    python dev/gif/assemble_gif.py
Output:
    dev/gif/racing-game.gif
    marketing/gif/fabric-racing-game.gif
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
FRAMES = sorted((ROOT / "dev" / "gif" / "frames").glob("f*.png"))
if not FRAMES:
    raise SystemExit("Nessun frame trovato in dev/gif/frames/")

OUT_DEV = ROOT / "dev" / "gif" / "racing-game.gif"
OUT_MK = ROOT / "marketing" / "gif" / "fabric-racing-game.gif"

# Ridimensiona per un file piu' leggero (mantiene le proporzioni 600x500).
TARGET_W = 480
FRAME_MS = 80          # ~12.5 fps (fluido)
LOOP = 0               # loop infinito

imgs = []
for fp in FRAMES:
    im = Image.open(fp).convert("RGB")
    if im.width != TARGET_W:
        h = round(im.height * TARGET_W / im.width)
        im = im.resize((TARGET_W, h), Image.LANCZOS)
    # Palette adattiva per ridurre il peso mantenendo buona qualita'
    im = im.quantize(colors=128, method=Image.MEDIANCUT, dither=Image.FLOYDSTEINBERG)
    imgs.append(im)

OUT_MK.parent.mkdir(parents=True, exist_ok=True)
save_kwargs = dict(
    save_all=True,
    append_images=imgs[1:],
    duration=FRAME_MS,
    loop=LOOP,
    optimize=True,
    disposal=2,
)
imgs[0].save(OUT_DEV, **save_kwargs)
imgs[0].save(OUT_MK, **save_kwargs)

for p in (OUT_DEV, OUT_MK):
    print(f"OK -> {p}  ({p.stat().st_size/1024:.0f} KB, {len(imgs)} frame, {TARGET_W}px, {1000/FRAME_MS:.1f} fps)")
