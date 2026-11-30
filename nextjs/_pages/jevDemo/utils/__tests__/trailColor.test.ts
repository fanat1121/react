import { describe, it, expect } from 'vitest';
import { hsvToRgb, trailColor } from '../trailColor';

describe('hsvToRgb', () => {
  it('色相 0 は赤、1/3 は緑、2/3 は青', () => {
    expect(hsvToRgb(0, 1, 1)).toEqual([255, 0, 0]);
    expect(hsvToRgb(1 / 3, 1, 1)).toEqual([0, 255, 0]);
    expect(hsvToRgb(2 / 3, 1, 1)).toEqual([0, 0, 255]);
  });
});

describe('trailColor', () => {
  it('最初のフレームは青寄り、最後のフレームは赤', () => {
    const [r1, , b1] = trailColor(0, 6);
    expect(b1).toBeGreaterThan(r1);
    expect(trailColor(5, 6)).toEqual([255, 25, 25]);
  });

  it('1枚だけなら青', () => {
    expect(trailColor(0, 1)).toEqual(trailColor(0, 2));
  });
});
