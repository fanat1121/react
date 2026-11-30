"""ボール数をコードで数える（Jev には数えさせない）

白い丸の塊を数え、フレームごとの最大値をボール数とする。
ボール同士が重なって少なく見えるフレームがあるため、最大値を取る。

使い方: python3 count_balls.py <フレームのフォルダ> <出力JSON> <サイトスワップ...>
"""
import json
import os
import sys

from PIL import Image

WHITE = 200
MIN_BLOB = 20  # 半分の解像度でのピクセル数
TOP_MARGIN = 8  # 上端に写り込むページ背景の帯を除く
ICON = 50  # 左上の更新アイコンを除く
SAMPLE_STEP = 7  # 何フレームおきに数えるか


def count(path):
    im = Image.open(path).convert('L')
    im = im.resize((im.width // 2, im.height // 2))
    w, h = im.size
    px = im.load()
    seen = set()
    n = 0
    for y in range(TOP_MARGIN, h):
        for x in range(w):
            if (x < ICON and y < ICON) or px[x, y] <= WHITE or (x, y) in seen:
                continue
            stack = [(x, y)]
            seen.add((x, y))
            size = 0
            while stack:
                cx, cy = stack.pop()
                size += 1
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < w and TOP_MARGIN <= ny < h and (nx, ny) not in seen and px[nx, ny] > WHITE:
                        seen.add((nx, ny))
                        stack.append((nx, ny))
            if size > MIN_BLOB:
                n += 1
    return n


def main():
    src, out, *patterns = sys.argv[1:]
    result = {}
    for p in patterns:
        # 撮影したフレームは _beats.json、動画から書き出したフレームは _times.json に枚数がある
        index = f'{src}/{p}_beats.json' if os.path.exists(f'{src}/{p}_beats.json') else f'{src}/{p}_times.json'
        frames = len(json.load(open(index)))
        result[p] = max(count(f'{src}/{p}_{i}.jpg') for i in range(0, frames, SAMPLE_STEP))
        print(f'{p}: {result[p]}個')
    json.dump(result, open(out, 'w'))


if __name__ == '__main__':
    main()
