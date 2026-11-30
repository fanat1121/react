// 窓ごと・線ごとに Jev の Noul で「頂点で止まりかけたボールがあるか」を聞く
// 答えは確率のまま保存し、しきい値で丸めない（丸めるのは decode.mjs でもしない）
//
// 使い方: [SCALES=<縮尺JSON>] node judge_windows.mjs <窓のフォルダ> <出力JSON> <サイトスワップ...>
// JEV_API_KEY は nextjs/.env.local から読み込む（中身は表示しない）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nextEnv from '@next/env';
import { TypeSafeClient, Image } from '@typesafe-ai/sdk';

const NEXT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
nextEnv.loadEnvConfig(NEXT_ROOT);

/** しきい値やプロンプトを調整したら、モデルは固定したまま測り直す */
const MODEL = 'jev-1.14.0';
/** 1リクエストに入れる窓の数（600×1002 の画像は 15枚で通り、20枚で max_tokens_exceeded） */
const PER_REQUEST = 8;
const TIMEOUT_MS = 120000;
const ALL_LINES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
/** 動画から作る窓（video/）は縮尺ごとに線の数が違う。SCALES に estimate_scale.py の出力を渡すと、線を 3〜M の数だけに絞る */
const SCALES = process.env.SCALES ? JSON.parse(fs.readFileSync(process.env.SCALES, 'utf8')) : null;
const linesOf = (pattern) => (SCALES ? ALL_LINES.slice(0, SCALES[pattern].scale - 2) : ALL_LINES);
const IMAGES_HEADER = { 'TypeSafe-Danger-Zone-Images': 'true' };

const about = (lines) =>
  '`windows` の各画像は、棒人間がボールジャグリングをしている動画の、ごく短い時間を1枚に重ねた残像です。' +
  '丸はボールの位置で、色は時刻を表します（青が古く、赤が新しい）。' +
  '速く動くボールは縦や斜めの筋になり、頂点で止まりかけたボールは色の違う丸が1か所に固まります。' +
  '水平の破線は高さの目盛りで、左端にラベル（' + lines[0] + '〜' + lines.at(-1) + '）があります。';

const question = (k, line) => ({
  type: 'noul',
  instructions: `\`state.windows[${k}]\` で、ラベル「${line}」の破線の上に、色の違う丸がほぼ同じ位置に重なって小さく固まっている（ボールがその高さで止まりかけている）`,
});

async function main() {
  const [dir, outPath, ...patterns] = process.argv.slice(2);
  if (!process.env.JEV_API_KEY) throw new Error('JEV_API_KEY が設定されていません (nextjs/.env.local)');
  const client = new TypeSafeClient({ apiKey: process.env.JEV_API_KEY, timeout: TIMEOUT_MS });
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'windows.json'), 'utf8'));
  const out = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, 'utf8')) : {};

  for (const pattern of patterns) {
    const centers = meta[pattern];
    const LINES = linesOf(pattern);
    const result = [];
    for (let start = 0; start < centers.length; start += PER_REQUEST) {
      const ids = centers.slice(start, start + PER_REQUEST).map((_, k) => start + k);
      const windows = ids.map((i) =>
        Image.fromBase64(fs.readFileSync(path.join(dir, `${pattern}_w${i}.jpg`)).toString('base64'))
      );
      const questions = Object.fromEntries(
        ids.flatMap((_, k) => LINES.map((line) => [`w${k}_${line}`, question(k, line)]))
      );
      const res = await client.systemOne({ model: MODEL, state: { about: about(LINES), windows }, questions }, { headers: IMAGES_HEADER });
      ids.forEach((i, k) => {
        result[i] = { center: centers[i], noul: Object.fromEntries(LINES.map((l) => [l, res.answers[`w${k}_${l}`].noul])) };
      });
    }
    out[pattern] = result;
    fs.writeFileSync(outPath, JSON.stringify(out, null, 1));
    console.log(`${pattern}: 判定済み（窓 ${centers.length}枚、リクエスト ${Math.ceil(centers.length / PER_REQUEST)}回）`);
  }
}

main();
