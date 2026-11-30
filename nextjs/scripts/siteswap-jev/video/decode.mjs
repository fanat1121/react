// アップロードされた動画の窓ごとの確率から、サイトスワップを選ぶ
//
// ../decode.mjs との違い
// - 縮尺（一番高い投げ M）は estimate_scale.py がコードで求める。候補は「一番高い投げ = M」のものに絞る
//   上端まで上がる投げがない動画は「一番高い投げが 4 以下」に絞る
// - 目盛りの線は数字 3〜M の頂点の高さ（A=3, B=4, ...）
// - 窓の中心は秒で持っている。1秒 = 3拍（標準速度）を前提にし、少しだけ幅を持たせて探す
//
// 使い方: node decode.mjs <Jevの判定JSON> <ボール数JSON> <縮尺JSON>
import fs from 'node:fs';
import { canonical, enumerateCandidates } from '../decode.mjs';

const LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const BEATS_PER_SECOND = 3;
/** 拍の速さのずれをこの範囲で探す */
const RATE_FACTORS = [0.98, 0.99, 1, 1.01, 1.02];
const NEAR = 0.2;
const FAR = 0.6;
const EPS = 0.02;
const PHASE_STEP = 0.05;
const MIN_SCALE_THROW = 5;
const LOW_MARGIN = 2;

export function candidatesFor(balls, { scale, reachesTop }) {
  return enumerateCandidates(balls).filter((c) => {
    const max = Math.max(...[...c].map(Number));
    return reachesTop ? max === scale : max < MIN_SCALE_THROW;
  });
}

export function logLikelihood(siteswap, windows) {
  const a = [...siteswap].map(Number);
  const lines = Object.keys(windows[0].noul);
  let best = -Infinity;
  for (const factor of RATE_FACTORS) {
    const centers = windows.map((w) => w.center * BEATS_PER_SECOND * factor);
    for (let rot = 0; rot < a.length; rot++) {
      for (let phase = 0; phase < 1; phase += PHASE_STEP) {
        const apexes = [];
        for (let k = Math.floor(centers[0] - 10); k <= Math.ceil(centers.at(-1)); k++) {
          const n = a[(((k + rot) % a.length) + a.length) % a.length];
          if (n >= 3) apexes.push({ n, t: k + phase + n / 2 });
        }
        let score = 0;
        windows.forEach((w, i) => {
          lines.forEach((label) => {
            const n = LABELS.indexOf(label) + 3;
            const d = Math.min(Infinity, ...apexes.filter((x) => x.n === n).map((x) => Math.abs(x.t - centers[i])));
            const p = w.noul[label];
            if (d <= NEAR) score += Math.log(p + EPS);
            else if (d > FAR) score += Math.log(1 - p + EPS);
          });
        });
        best = Math.max(best, score);
      }
    }
  }
  return best;
}

function main() {
  const [jevPath, ballsPath, scalesPath] = process.argv.slice(2);
  const jev = JSON.parse(fs.readFileSync(jevPath, 'utf8'));
  const balls = JSON.parse(fs.readFileSync(ballsPath, 'utf8'));
  const scales = JSON.parse(fs.readFileSync(scalesPath, 'utf8'));
  let correct = 0;
  for (const [pattern, windows] of Object.entries(jev)) {
    const candidates = candidatesFor(balls[pattern], scales[pattern]);
    const ranked = candidates.map((c) => ({ c, s: logLikelihood(c, windows) })).sort((x, y) => y.s - x.s);
    const second = ranked[1] ?? { c: '-', s: -Infinity };
    const margin = ranked[0].s - second.s;
    // ファイル名のパターンは採点用。判定には使っていない
    const truth = canonical([...pattern].map(Number));
    const rank = ranked.findIndex((x) => x.c === truth) + 1;
    if (ranked[0].c === truth) correct++;
    console.log(
      `${pattern.padEnd(6)} 候補${String(candidates.length).padStart(4)}件  ` +
        `1位=${ranked[0].c}(${ranked[0].s.toFixed(1)}) 2位=${second.c}(${second.s.toFixed(1)})  ` +
        `点差=${margin.toFixed(1)}${margin < LOW_MARGIN ? '（僅差）' : ''}  正解の順位=${rank || '候補外'} ${ranked[0].c === truth ? '✅' : '❌'}`
    );
  }
  console.log(`正解: ${correct}/${Object.keys(jev).length}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
