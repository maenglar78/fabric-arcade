"""Cattura i frame deterministici di city.html chiamando window.renderFrame(t).

Uso:
    python dev/gif/city/capture.py
Output:
    dev/gif/city/frames/f000.png ... (TOTAL_FRAMES)
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
HTML = (HERE / "city.html").as_uri() + "?static"
FRAMES = HERE / "frames"
FRAMES.mkdir(exist_ok=True)

# pulizia frame vecchi
for old in FRAMES.glob("f*.png"):
    old.unlink()

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 360, "height": 360}, device_scale_factor=2)
    page.goto(HTML)
    page.wait_for_timeout(600)  # font/emoji load
    total = page.evaluate("window.TOTAL_FRAMES")
    shot = page.locator("#shot")
    for i in range(total):
        t = i / total
        page.evaluate("(t) => window.renderFrame(t)", t)
        page.wait_for_timeout(10)
        shot.screenshot(path=str(FRAMES / f"f{i:03d}.png"))
    browser.close()

print(f"OK -> {total} frame in {FRAMES}")
