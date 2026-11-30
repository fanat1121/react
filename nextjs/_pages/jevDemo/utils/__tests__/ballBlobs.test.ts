import { describe, it, expect } from 'vitest';
import { findBlobs, whiteMask } from '../ballBlobs';

const WIDTH = 40;
const HEIGHT = 30;

function maskWithSquares(squares: { x: number; y: number; side: number }[]): Uint8Array {
  const mask = new Uint8Array(WIDTH * HEIGHT);
  for (const { x, y, side } of squares) {
    for (let dy = 0; dy < side; dy++) for (let dx = 0; dx < side; dx++) mask[(y + dy) * WIDTH + x + dx] = 1;
  }
  return mask;
}

describe('whiteMask', () => {
  it('明るい画素だけを 1 にする', () => {
    const rgba = new Uint8ClampedArray([255, 255, 255, 255, 90, 90, 90, 255, 0, 0, 0, 255]);
    expect([...whiteMask(rgba, 3, 1)]).toEqual([1, 0, 0]);
  });
});

describe('findBlobs', () => {
  it('つながった白い塊ごとに中心と大きさを返す', () => {
    const blobs = findBlobs(maskWithSquares([{ x: 2, y: 2, side: 5 }, { x: 20, y: 10, side: 6 }]), WIDTH, HEIGHT);
    expect(blobs).toHaveLength(2);
    expect(blobs[0]).toEqual({ x: 4, y: 4, size: 25 });
    expect(blobs[1]).toEqual({ x: 22.5, y: 12.5, size: 36 });
  });

  it('小さすぎる塊はノイズとして数えない', () => {
    expect(findBlobs(maskWithSquares([{ x: 2, y: 2, side: 4 }]), WIDTH, HEIGHT)).toHaveLength(0);
  });

  it('maxY より下の塊は見ない', () => {
    expect(findBlobs(maskWithSquares([{ x: 2, y: 20, side: 6 }]), WIDTH, HEIGHT, 15)).toHaveLength(0);
  });
});
