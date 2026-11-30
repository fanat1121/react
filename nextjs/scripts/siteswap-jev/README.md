# siteswap-jev

ジャグリングの動画から、Jev（TypeSafe AI の System One）を使ってサイトスワップを判定する実験用スクリプト。
動画は [サイトスワップマスターのシミュレーター](https://umejugg.com/siteswapmaster/simulation) で作る（CG）。
検討の経緯と結果は `docs/research/2026-11-30-jev-siteswap.md` を参照。

## 役割分担

| 段階 | 担当 | 内容 |
|---|---|---|
| 撮影 | コード | 縮尺を固定し、再生を遅くして、拍の時計付きで撮る |
| ボール数 | コード | 白い丸を数える（Jev は数え上げが苦手） |
| 窓の残像 | コード | 0.25拍ずつずらした短い窓で残像を作り、高さの目盛り A〜G を描く |
| 頂点の判定 | **Jev** | 窓ごと・線ごとに Noul で「頂点で止まりかけたボールがあるか」を聞く |
| サイトスワップの決定 | コード | 候補を全部挙げ、Jev の確率と照合して一番辻褄が合うものを選ぶ |

## 前提
- `nextjs/` で `npm install` 済み（`@playwright/test`、`@typesafe-ai/sdk`、`@next/env` を使う）
- Playwright の Chromium が入っている（`npx playwright install chromium`）
- Python 3 と Pillow
- `nextjs/.env.local` に `JEV_API_KEY` がある

## 実行（`nextjs/scripts/siteswap-jev/` で）

```bash
P="3 531 97531"
node capture.cjs out/frames $P                               # 撮影（1パターン 15秒ほど）
python3 count_balls.py out/frames out/balls.json $P           # ボール数
python3 make_windows.py out/frames out/windows $P             # 窓の残像（1パターン 33枚）
node judge_windows.mjs out/windows out/jev_windows.json $P    # Jev（1パターン 5リクエスト）
node decode.mjs out/jev_windows.json out/balls.json           # 照合して決定・採点
```

- 出力は `out/` に入る（git 管理外）
- `decode.mjs` の採点は、ファイル名のパターンを正解として使う。判定そのものには使っていない
- 点差が 2 未満のものには「僅差」と表示する

## 主な定数
- 縮尺: `FIX = 9`（`capture.cjs` と `make_windows.py` で同じ値にする）
- 窓: 幅 ±0.3拍、0.25拍おき、15.5〜23.5拍（`make_windows.py`）
- 候補: 周期5以下、数字9以下（`decode.mjs`）
- モデル: `jev-1.14.0` に固定（`judge_windows.mjs`）

## experiments/
途中で試して、うまくいかなかった方式のスクリプト。番号はドキュメントのステップに対応する。
出力先を引数で受けるだけの簡易版で、`judge_windows.mjs` ほど整理していない。

| ファイル | 内容 |
|---|---|
| `capture_basic.cjs` | 縮尺を固定しない撮影（環境変数 FRAMES / INTERVAL / WARMUP） |
| `capture_fixed_scale.cjs` | 縮尺を固定した撮影（拍の時計なし） |
| `01_ball_count_choice.mjs` | ボール数を Choice で聞く |
| `02_siteswap_choice_frames.mjs` | サイトスワップを Choice で聞く（フレームを並べる。環境変数 N / STEP / ONLY） |
| `03_make_trail.py` / `03_siteswap_choice_trail.mjs` | 残像1枚で Choice |
| `04_features_noul.mjs` | 残像に形の特徴を Noul で聞く |
| `05_make_trail_ruler.py` / `05_ruler_noul.mjs` | 高さの目盛り付き残像で、線ごとに Noul |
| `apex_truth.py` | CG のボールをコードで追跡し、頂点の拍と高さを出す（採点の参考用） |

## video/（アップロードした動画から判定する）
シミュレーターの「動画を保存」で出した mp4 から判定する。シミュレーターの内部は使わない。画面（jev-demo）に組み込んだものと同じ方式。

```bash
P="531 97531"
node video/record_videos.cjs out/videos $P                       # 「動画を保存」ボタンで mp4 を出す
node video/extract_frames.cjs out/videos out/vframes $P          # 30fps でフレームを書き出す（インストール済みの Chrome を使う）
python3 count_balls.py out/vframes out/vballs.json $P
python3 video/estimate_scale.py out/vframes out/vscales.json $P  # 一番高い投げ（縮尺）を求める
python3 video/make_windows.py out/vframes out/vscales.json out/vwindows $P
SCALES=out/vscales.json node judge_windows.mjs out/vwindows out/jev_vwindows.json $P
node video/decode.mjs out/jev_vwindows.json out/vballs.json out/vscales.json
```
