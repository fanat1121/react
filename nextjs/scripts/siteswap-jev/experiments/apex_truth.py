# CG のボールをコードで追跡し、頂点（y が極小）の拍時刻と高さ（どの線か）を出す。Jev 判定の採点用
import sys, json
from PIL import Image
src = sys.argv[1]; pats = sys.argv[3:]
FIX = 9
LINES = {t: 2 * (395 - 355 * t * t / (FIX * FIX)) for t in range(3, 10)}
def blobs(path):
    im = Image.open(path).convert('L'); im = im.resize((im.width // 2, im.height // 2)); w, h = im.size; px = im.load()
    seen = set(); out = []
    for y in range(0, h):
        for x in range(0, w):
            if (x < 50 and y < 50) or px[x, y] <= 200 or (x, y) in seen: continue
            st = [(x, y)]; seen.add((x, y)); pts = []
            while st:
                cx, cy = st.pop(); pts.append((cx, cy))
                for nx, ny in ((cx+1,cy),(cx-1,cy),(cx,cy+1),(cx,cy-1)):
                    if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in seen and px[nx, ny] > 200:
                        seen.add((nx, ny)); st.append((nx, ny))
            if len(pts) > 20:
                out.append((2 * sum(p[0] for p in pts) / len(pts), 2 * sum(p[1] for p in pts) / len(pts)))
    return out
def nearest(b, cands, lim=120):
    best = min(cands, key=lambda c: (c[0]-b[0])**2 + (c[1]-b[1])**2, default=None)
    return best if best and ((best[0]-b[0])**2 + (best[1]-b[1])**2) ** .5 < lim else None
res = {}
for p in pats:
    beats = json.load(open(f'{src}/{p}_beats.json')); n = len(beats)
    fr = [blobs(f'{src}/{p}_{i}.jpg') for i in range(n)]
    ev = []
    for i in range(1, n - 1):
        for b in fr[i]:
            a, c = nearest(b, fr[i-1]), nearest(b, fr[i+1])
            if a and c and b[1] <= a[1] and b[1] <= c[1] and b[1] < LINES[3] + 40:
                t = min(LINES, key=lambda k: abs(LINES[k] - b[1]))
                if abs(LINES[t] - b[1]) < 45: ev.append((round(beats[i], 2), t))
    # 近い時刻の重複をまとめる
    ev.sort(); merged = []
    for e in ev:
        if merged and merged[-1][1] == e[1] and e[0] - merged[-1][0] < 0.5: continue
        merged.append(e)
    res[p] = merged
    print(p, ' '.join(f'{t:.1f}:{v}' for t, v in merged))
json.dump(res, open(f'{src}/apex_truth.json', 'w'))
