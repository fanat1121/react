"""短い時間の窓ごとに残像を作り、高さの目盛りを描く

- 窓は STEP 拍ずつずらし、中心から ±HALF 拍のフレームを重ねる
- ボールの位置は時刻で色分けする（青が古く、赤が新しい）
- 投げの数字 3〜9 の頂点の高さに破線を引き、A〜G のラベルを付ける
  （Jev に数字を読ませないため。ラベルと数字の対応はコードだけが持つ）

使い方: python3 make_windows.py <フレームのフォルダ> <出力先> <サイトスワップ...>
出力: <出力先>/<パターン>_w<連番>.jpg と windows.json（各窓の中心の拍）
"""
import colorsys
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

FIX = 9  # capture.cjs と同じ値
SCALE = 2  # deviceScaleFactor
HALF = 0.3
STEP = 0.25
START = 15.5
END = 23.5
OUT_WIDTH = 600
WHITE = 200
LABELS = {3: 'A', 4: 'B', 5: 'C', 6: 'D', 7: 'E', 8: 'F', 9: 'G'}
FONT_PATH = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def apex_y(n):
    """数字 n の投げの頂点の y 座標（シミュレーターの式: 395 - 355·n²/M²）"""
    return (395 - 355 * n * n / (FIX * FIX)) * SCALE


def window_image(frames):
    base = frames[len(frames) // 2].copy()
    w, h = base.size
    for j, f in enumerate(frames):
        mask = f.convert('L').point(lambda v: 255 if v > WHITE else 0)
        mask.paste(0, (0, 0, 100, 100))  # 左上の更新アイコン
        hue = 0.66 * (1 - j / max(1, len(frames) - 1))
        r, g, b = [int(c * 255) for c in colorsys.hsv_to_rgb(hue, 0.9, 1.0)]
        base = Image.composite(Image.new('RGB', (w, h), (r, g, b)), base, mask)
    draw = ImageDraw.Draw(base)
    font = ImageFont.truetype(FONT_PATH, 26)
    for n, label in LABELS.items():
        y = apex_y(n)
        for x in range(60, w, 16):
            draw.line([(x, y), (x + 8, y)], fill=(255, 255, 255), width=2)
        draw.text((10, y - 15), label, fill=(255, 255, 255), font=font)
    return base.resize((OUT_WIDTH, round(h * OUT_WIDTH / w)))


def main():
    src, out, *patterns = sys.argv[1:]
    os.makedirs(out, exist_ok=True)
    centers = [round(START + k * STEP, 2) for k in range(int((END - START) / STEP) + 1)]
    meta_path = f'{out}/windows.json'
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    for p in patterns:
        beats = json.load(open(f'{src}/{p}_beats.json'))
        for i, c in enumerate(centers):
            idx = [k for k, b in enumerate(beats) if abs(b - c) <= HALF]
            frames = [Image.open(f'{src}/{p}_{k}.jpg').convert('RGB') for k in idx]
            window_image(frames).save(f'{out}/{p}_w{i}.jpg', quality=88)
        meta[p] = centers
        print(f'{p}: 窓 {len(centers)}枚')
    json.dump(meta, open(meta_path, 'w'))


if __name__ == '__main__':
    main()
