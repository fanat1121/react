import { describe, it, expect } from 'vitest';
import { apexY, framesInWindow, rulerLines, windowCenters } from '../siteswapRuler';

describe('apexY', () => {
  it('一番高い投げは画面の上端 (y=40) に来る', () => {
    expect(apexY(5, 5)).toBe(40);
    expect(apexY(9, 9)).toBe(40);
  });

  it('縮尺が大きいほど、同じ数字の頂点は低くなる', () => {
    expect(apexY(3, 5)).toBeCloseTo(267.2, 1);
    expect(apexY(3, 9)).toBeCloseTo(355.6, 1);
  });

  it('縮尺は最小5として扱う', () => {
    expect(apexY(3, 4)).toBe(apexY(3, 5));
  });
});

describe('rulerLines', () => {
  it('数字 3〜縮尺 の線に A から順にラベルを付ける', () => {
    const lines = rulerLines(7);
    expect(lines.map((l) => l.label)).toEqual(['A', 'B', 'C', 'D', 'E']);
    expect(lines.map((l) => l.throwHeight)).toEqual([3, 4, 5, 6, 7]);
    expect(lines.at(-1)?.y).toBe(40);
  });
});

describe('windowCenters / framesInWindow', () => {
  it('窓は 1秒から 0.25拍 (1/12秒) おきに 33枚', () => {
    const centers = windowCenters();
    expect(centers).toHaveLength(33);
    expect(centers[0]).toBe(1);
    expect(centers[12]).toBeCloseTo(2, 6);
  });

  it('中心から ±0.3拍 (±0.1秒) のフレームを選ぶ', () => {
    const times = Array.from({ length: 60 }, (_, k) => (k + 0.5) / 30);
    expect(framesInWindow(times, 1)).toEqual([27, 28, 29, 30, 31, 32]);
  });
});
