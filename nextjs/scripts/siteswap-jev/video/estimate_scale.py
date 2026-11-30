"""動画の縮尺（一番高い投げの数字 M）をコードで求める

シミュレーターは一番高い投げ M（最小5）の頂点が画面の上端（y=40）に来るように縮尺を変える。
上端まで上がるボールの頂点付近の曲がり具合（放物線 y = c + a·t² の a、ピクセル/フレーム²）は、
M が大きいほど小さくなる（滞空時間が長いのに、同じ高さしか上がらないため）。

- 頂点の前後 K フレームの高さから a を出す。別のボールと取り違えると a は小さく出るので、最大値を使う
- 上端まで上がるボールがなければ、一番高い投げは 4 以下（縮尺は M=5）

使い方: python3 estimate_scale.py <フレームのフォルダ> <出力JSON> <サイトスワップ...>
出力: {パターン: {"scale": M, "reachesTop": bool, "curvature": a}}
"""
import json
import math
import os
import sys

from PIL import Image

WHITE = 200
MIN_BLOB = 20
SEARCH_BOTTOM = 330  # 手元より上だけを見る
TOP_Y = 55  # 頂点がこれより上なら「上端まで上がった」
K = 6
# 30fps・標準速度で実測した、M ごとの a の代表値（M=5〜9）
CURVATURE = {5: 0.84, 6: 0.55, 7: 0.39, 8: 0.265, 9: 0.205}


def blob_ys(path):
    im = Image.open(path).convert('L')
    w = im.width
    px = im.load()
    seen = set()
    ys = []
    for y in range(SEARCH_BOTTOM):
        for x in range(w):
            if px[x, y] <= WHITE or (x, y) in seen:
                continue
            stack = [(x, y)]
            seen.add((x, y))
            pts = []
            while stack:
                cx, cy = stack.pop()
                pts.append(cy)
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < w and 0 <= ny < SEARCH_BOTTOM and (nx, ny) not in seen and px[nx, ny] > WHITE:
                        seen.add((nx, ny))
                        stack.append((nx, ny))
            if len(pts) > MIN_BLOB:
                ys.append(sum(pts) / len(pts))
    return ys


def classify(a):
    """a に一番近い M を対数で選ぶ"""
    return min(CURVATURE, key=lambda m: abs(math.log(a) - math.log(CURVATURE[m])))


def estimate(top):
    est = []
    for t in range(K, len(top) - K):
        if top[t] >= TOP_Y or top[t] > min(top[t - K:t + K + 1]):
            continue
        before, after = top[t - K], top[t + K]
        rise = before + after - 2 * top[t]
        # 前後で高さが大きく違うものは、別のボールに乗り換えているので使わない
        if max(before, after) < 200 and abs(before - after) < 0.5 * rise + 3:
            est.append(rise / (2 * K * K))
    return max(est) if est else None


def main():
    src, out, *patterns = sys.argv[1:]
    result = json.load(open(out)) if os.path.exists(out) else {}
    for p in patterns:
        times = json.load(open(f'{src}/{p}_times.json'))
        top = [min(blob_ys(f'{src}/{p}_{i}.jpg') or [math.inf]) for i in range(len(times))]
        a = estimate(top)
        result[p] = {'scale': classify(a) if a else 5, 'reachesTop': a is not None, 'curvature': a}
        print(f"{p}: M={result[p]['scale']}{'' if a else '（上端まで上がる投げなし）'} a={a}")
    json.dump(result, open(out, 'w'), indent=1)


if __name__ == '__main__':
    main()
