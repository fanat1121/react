import { describe, it, expect } from 'vitest';
import { estimateScale } from '../siteswapScale';

/** 頂点 y=40 の放物線を、指定のフレームで繰り返す。それ以外のフレームは上の方にボールがない */
function topYs(curvature: number, apexFrames: number[], length = 180): number[] {
  return Array.from({ length }, (_, t) => {
    const nearest = Math.min(...apexFrames.map((a) => Math.abs(t - a)));
    const y = 40 + curvature * nearest * nearest;
    return y < 330 ? y : Infinity;
  });
}

describe('estimateScale', () => {
  it.each([
    [0.84, 5],
    [0.55, 6],
    [0.39, 7],
    [0.265, 8],
    [0.205, 9],
  ])('頂点付近の曲がり具合 %f から縮尺 %i を求める', (curvature, scale) => {
    const result = estimateScale(topYs(curvature, [30, 90, 150]));
    expect(result.scale).toBe(scale);
    expect(result.reachesTop).toBe(true);
    expect(result.curvature).toBeCloseTo(curvature, 6);
  });

  it('上端まで上がる投げがなければ、縮尺5・上端なしとする', () => {
    const low = Array.from({ length: 180 }, () => 260);
    expect(estimateScale(low)).toEqual({ scale: 5, reachesTop: false, curvature: null });
  });
});
