// Jev の窓ごとの確率から、サイトスワップを選ぶ（計算・照合はすべてコード）
//
// 1. ボール数・周期・最大の数字から、成立するサイトスワップを全部挙げる
// 2. 候補ごとに「どの窓のどの線に頂点が来るはずか」を予測する（頂点は 投げた拍 + n/2 に来る）
// 3. Jev の確率と照合して対数尤度を出し、一番辻褄が合う候補を選ぶ
//    yes の予測には log(p)、no の予測には log(1 - p) を足す。境目の窓は使わない
//
// 使い方: node decode.mjs <Jevの判定JSON> <ボール数JSON> [正解を知っている場合は採点する]
import fs from 'node:fs';

const LINE_OF = { 3: 'A', 4: 'B', 5: 'C', 6: 'D', 7: 'E', 8: 'F', 9: 'G' };
/** 頂点からこの拍以内の窓は「頂点が写るはず」として扱う */
const NEAR = 0.2;
/** 頂点からこの拍より離れた窓は「頂点が写らないはず」として扱う。間の窓は使わない */
const FAR = 0.6;
const EPS = 0.02;
const MAX_PERIOD = 5;
const MAX_THROW = 9;
const PHASE_STEP = 0.05;
/** 窓の幅の半分（make_windows.py の HALF と同じ） */
const WINDOW_HALF = 0.3;
/** 1位と2位の点差がこれ未満なら、自信がないものとして印を付ける */
const LOW_MARGIN = 2;

const isValid = (a) => new Set(a.map((v, i) => (v + i) % a.length)).size === a.length;
const isMinimalPeriod = (a) =>
  !Array.from({ length: a.length - 1 }, (_, i) => i + 1).some(
    (p) => a.length % p === 0 && a.every((v, i) => v === a[i % p])
  );
/** 回転したものは同じパターンなので、辞書順で最大の回転に揃える（531 / 315 / 153 → 531） */
export const canonical = (a) =>
  a.map((_, r) => a.slice(r).concat(a.slice(0, r)).join('')).sort().at(-1);

export function enumerateCandidates(balls) {
  const set = new Set();
  for (let period = 1; period <= MAX_PERIOD; period++) {
    const a = Array(period).fill(0);
    const rec = (i, sum) => {
      if (i === period) {
        if (sum === balls * period && isValid(a) && isMinimalPeriod(a)) set.add(canonical(a));
        return;
      }
      for (let v = 0; v <= MAX_THROW; v++) {
        a[i] = v;
        rec(i + 1, sum + v);
      }
    };
    rec(0, 0);
  }
  return [...set];
}

export function logLikelihood(siteswap, windows) {
  const a = [...siteswap].map(Number);
  const lo = windows[0].center - WINDOW_HALF;
  const hi = windows.at(-1).center + WINDOW_HALF;
  let best = -Infinity;
  for (let rot = 0; rot < a.length; rot++) {
    for (let phase = 0; phase < 1; phase += PHASE_STEP) {
      // 3 以上の投げだけが目盛りの線に頂点を作る（1 は手渡し、2 は持ったまま）
      const apexes = [];
      for (let k = Math.floor(lo - MAX_THROW); k <= Math.ceil(hi); k++) {
        const n = a[(((k + rot) % a.length) + a.length) % a.length];
        if (n >= 3) apexes.push({ n, t: k + phase + n / 2 });
      }
      let score = 0;
      for (const w of windows) {
        for (let n = 3; n <= MAX_THROW; n++) {
          const d = Math.min(Infinity, ...apexes.filter((x) => x.n === n).map((x) => Math.abs(x.t - w.center)));
          const p = w.noul[LINE_OF[n]];
          if (d <= NEAR) score += Math.log(p + EPS);
          else if (d > FAR) score += Math.log(1 - p + EPS);
        }
      }
      best = Math.max(best, score);
    }
  }
  return best;
}

function main() {
  const [jevPath, ballsPath] = process.argv.slice(2);
  const jev = JSON.parse(fs.readFileSync(jevPath, 'utf8'));
  const balls = JSON.parse(fs.readFileSync(ballsPath, 'utf8'));
  let correct = 0;
  for (const [pattern, windows] of Object.entries(jev)) {
    const candidates = enumerateCandidates(balls[pattern]);
    const ranked = candidates
      .map((c) => ({ c, s: logLikelihood(c, windows) }))
      .sort((x, y) => y.s - x.s);
    const margin = ranked[0].s - ranked[1].s;
    // ファイル名のパターンは採点用。判定には使っていない
    const truth = canonical([...pattern].map(Number));
    const rank = ranked.findIndex((x) => x.c === truth) + 1;
    if (ranked[0].c === truth) correct++;
    console.log(
      `${pattern.padEnd(6)} 候補${String(candidates.length).padStart(4)}件  ` +
        `1位=${ranked[0].c}(${ranked[0].s.toFixed(1)}) 2位=${ranked[1].c}(${ranked[1].s.toFixed(1)})  ` +
        `点差=${margin.toFixed(1)}${margin < LOW_MARGIN ? '（僅差）' : ''}  正解の順位=${rank} ${ranked[0].c === truth ? '✅' : '❌'}`
    );
  }
  console.log(`正解: ${correct}/${Object.keys(jev).length}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
