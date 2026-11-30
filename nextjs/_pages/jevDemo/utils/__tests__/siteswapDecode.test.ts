import { describe, it, expect } from 'vitest';
import { RULER_LABELS } from '../../const/siteswap';
import { windowCenters } from '../siteswapRuler';
import { rankSiteswaps } from '../siteswapDecode';
import type { WindowJudgement } from '../siteswapDecode';

/**
 * 正解のサイトスワップから、Jev が「頂点の窓は 0.6、それ以外は 0.05」と答えた場合の判定を作る
 * 拍の時計は 1秒 = 3拍、拍の中の位置は phase
 */
function judgementsFor(siteswap: string, scale: number, phase = 0.3): WindowJudgement[] {
  const throws = [...siteswap].map(Number);
  const labels = RULER_LABELS.slice(0, scale - 2);
  return windowCenters().map((center) => {
    const beat = center * 3;
    const noul = Object.fromEntries(
      labels.map((label, j) => {
        const n = j + 3;
        let hit = false;
        for (let k = Math.floor(beat) - 10; k <= Math.ceil(beat); k++) {
          const thrown = throws[((k % throws.length) + throws.length) % throws.length];
          if (thrown === n && Math.abs(k + phase + n / 2 - beat) <= 0.15) hit = true;
        }
        return [label, hit ? 0.6 : 0.05];
      })
    );
    return { center, noul };
  });
}

describe('rankSiteswaps', () => {
  it.each([
    ['531', 3, 5],
    ['97531', 5, 9],
    ['744', 5, 7],
  ])('%s の答えから %s を1位に選ぶ', (siteswap, balls, scale) => {
    const result = rankSiteswaps(judgementsFor(siteswap, scale), balls, { scale, reachesTop: true }, 5);
    expect(result.ranking[0].siteswap).toBe(siteswap);
    expect(result.ranking).toHaveLength(5);
    expect(result.margin).toBeGreaterThan(0);
  });

  it('点差が小さいときは僅差とする', () => {
    const flat = windowCenters().map((center) => ({ center, noul: { A: 0.5, B: 0.5, C: 0.5 } }));
    const result = rankSiteswaps(flat, 3, { scale: 5, reachesTop: true }, 5);
    expect(result.isLowMargin).toBe(true);
  });
});
