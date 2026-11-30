import { describe, it, expect } from 'vitest';
import { canonicalSiteswap, enumerateSiteswaps, filterByScale, isValidSiteswap } from '../siteswapCandidates';

describe('isValidSiteswap', () => {
  it('どの拍にも1個ずつ落ちてくる並びだけを成立とする', () => {
    expect(isValidSiteswap([5, 3, 1])).toBe(true);
    expect(isValidSiteswap([9, 7, 5, 3, 1])).toBe(true);
    expect(isValidSiteswap([5, 4, 3])).toBe(false);
  });
});

describe('canonicalSiteswap', () => {
  it('回転したものを、辞書順で最大の回転に揃える', () => {
    expect(canonicalSiteswap([1, 5, 3])).toBe('531');
    expect(canonicalSiteswap([3, 1, 5])).toBe('531');
    expect(canonicalSiteswap([4, 1, 4])).toBe('441');
  });
});

describe('enumerateSiteswaps', () => {
  it('ボール数が合う成立パターンを、回転と繰り返しを除いて挙げる', () => {
    const three = enumerateSiteswaps(3, 3, 5);
    expect([...three].sort()).toEqual(['3', '42', '423', '441', '504', '51', '522', '531']);
    expect(three).not.toContain('315');
    expect(three).not.toContain('33');
    expect(three).not.toContain('543');
  });

  it('既定の上限 (周期5・数字9) で 97531 を含む', () => {
    expect(enumerateSiteswaps(5)).toContain('97531');
  });
});

describe('filterByScale', () => {
  const candidates = ['3', '423', '531', '51', '744', '9151'];

  it('上端まで上がる投げがあれば、一番高い投げが縮尺と同じものに絞る', () => {
    expect(filterByScale(candidates, { scale: 5, reachesTop: true })).toEqual(['531', '51']);
    expect(filterByScale(candidates, { scale: 9, reachesTop: true })).toEqual(['9151']);
  });

  it('上端まで上がる投げがなければ、一番高い投げが 4 以下のものに絞る', () => {
    expect(filterByScale(candidates, { scale: 5, reachesTop: false })).toEqual(['3', '423']);
  });
});
