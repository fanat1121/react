import sys, colorsys
from PIL import Image, ImageChops
src, out, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
pats = sys.argv[4:]
for p in pats:
    frames = [Image.open(f'{src}/{p}_{i}.jpg').convert('RGB') for i in range(n)]
    base = frames[n // 2].copy()
    w, h = base.size
    for i, f in enumerate(frames):
        mask = f.convert('L').point(lambda v: 255 if v > 200 else 0)
        mask.paste(0, (0, 0, w, 90))  # 左上の更新アイコンを除く
        hue = 0.66 * (1 - i / (n - 1))  # 青(古い) → 赤(新しい)
        r, g, b = [int(c * 255) for c in colorsys.hsv_to_rgb(hue, 0.9, 1.0)]
        base = Image.composite(Image.new('RGB', (w, h), (r, g, b)), base, mask)
    base.save(f'{out}/{p}.jpg', quality=85)
