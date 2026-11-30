"""アップロードされた動画（シミュレーターの「動画を保存」）から、短い窓の残像を作る

前提（シミュレーターの標準速度で録った動画）
- 拍は 1秒 = 3拍で一定（速度スライダーが 100 のとき）
- 縮尺はパターンごとに変わるので、estimate_scale.py で求めた M を使う
- 数字 3〜M の頂点の高さ（395 − 355·n²/M²）に破線を引き、A から順にラベルを付ける
  （Jev に数字を読ませないため。ラベルと数字の対応はコードだけが持つ）

使い方: python3 make_windows.py <フレームのフォルダ> <縮尺JSON> <出力先> <サイトスワップ...>
出力: <出力先>/<パターン>_w<連番>.jpg と windows.json（各窓の中心の秒）
"""
import colorsys
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

BEATS_PER_SECOND = 3
HALF_BEATS = 0.3
STEP_BEATS = 0.25
START_SECONDS = 1.0
WINDOW_COUNT = 33
UPSCALE = 2
WHITE = 200
HAND_Y = 395
RISE = 355
LABELS = 'ABCDEFG'
FONT_PATH = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def line_ys(scale):
    """数字 3〜scale の頂点の高さ（動画の座標）"""
    return [HAND_Y - RISE * n * n / (scale * scale) for n in range(3, scale + 1)]


def window_image(frames, scale):
    frames = [f.resize((f.width * UPSCALE, f.height * UPSCALE)) for f in frames]
    base = frames[len(frames) // 2].copy()
    w, h = base.size
    for j, f in enumerate(frames):
        mask = f.convert('L').point(lambda v: 255 if v > WHITE else 0)
        hue = 0.66 * (1 - j / max(1, len(frames) - 1))
        r, g, b = [int(c * 255) for c in colorsys.hsv_to_rgb(hue, 0.9, 1.0)]
        base = Image.composite(Image.new('RGB', (w, h), (r, g, b)), base, mask)
    draw = ImageDraw.Draw(base)
    font = ImageFont.truetype(FONT_PATH, 26)
    for label, y in zip(LABELS, line_ys(scale)):
        y *= UPSCALE
        for x in range(60, w, 16):
            draw.line([(x, y), (x + 8, y)], fill=(255, 255, 255), width=2)
        draw.text((10, y - 15), label, fill=(255, 255, 255), font=font)
    return base


def main():
    src, scale_path, out, *patterns = sys.argv[1:]
    scales = json.load(open(scale_path))
    os.makedirs(out, exist_ok=True)
    meta_path = f'{out}/windows.json'
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    half = HALF_BEATS / BEATS_PER_SECOND
    centers = [round(START_SECONDS + k * STEP_BEATS / BEATS_PER_SECOND, 4) for k in range(WINDOW_COUNT)]
    for p in patterns:
        times = json.load(open(f'{src}/{p}_times.json'))
        for i, c in enumerate(centers):
            idx = [k for k, t in enumerate(times) if abs(t - c) <= half]
            frames = [Image.open(f'{src}/{p}_{k}.jpg').convert('RGB') for k in idx]
            window_image(frames, scales[p]['scale']).save(f'{out}/{p}_w{i}.jpg', quality=88)
        meta[p] = centers
        print(f'{p}: 窓 {len(centers)}枚')
    json.dump(meta, open(meta_path, 'w'))


if __name__ == '__main__':
    main()
