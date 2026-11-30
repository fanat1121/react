# 残像に「投げの数字ごとの頂点の高さ」の線を引く。線の位置はシミュレーターの式から計算（縮尺は M=FIX で固定）
import sys, colorsys
from PIL import Image, ImageDraw, ImageFont
src, out, n, FIX = sys.argv[1], sys.argv[2], int(sys.argv[3]), 9
pats = sys.argv[4:]
SCALE = 2  # deviceScaleFactor
LABELS = {3: 'A', 4: 'B', 5: 'C', 6: 'D', 7: 'E', 8: 'F', 9: 'G'}
def apex_y(t):  # canvas 座標の頂点（ボール中心）
    return 395 - 355 * t * t / (FIX * FIX)
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
except Exception:
    font = ImageFont.load_default()
for p in pats:
    frames = [Image.open(f'{src}/{p}_{i}.jpg').convert('RGB') for i in range(n)]
    base = frames[n // 2].copy(); w, h = base.size
    for i, f in enumerate(frames):
        mask = f.convert('L').point(lambda v: 255 if v > 200 else 0)
        mask.paste(0, (0, 0, 100, 100))  # 左上の更新アイコンだけ除く
        hue = 0.66 * (1 - i / (n - 1))
        r, g, b = [int(c * 255) for c in colorsys.hsv_to_rgb(hue, 0.9, 1.0)]
        base = Image.composite(Image.new('RGB', (w, h), (r, g, b)), base, mask)
    d = ImageDraw.Draw(base)
    for t, lab in LABELS.items():
        y = apex_y(t) * SCALE
        for x in range(60, w, 16):
            d.line([(x, y), (x + 8, y)], fill=(255, 255, 255), width=2)
        d.text((10, y - 15), lab, fill=(255, 255, 255), font=font)
    base.save(f'{out}/{p}.jpg', quality=88)
