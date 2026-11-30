import { MIN_BLOB_SIZE, WHITE_THRESHOLD } from '../const/siteswap';

export type Blob = {
  x: number;
  y: number;
  size: number;
};

/**
 * RGBA の画素から、白い画素の位置を 1/0 で持つマスクを作る
 * (シミュレーターのボールは白、背景は灰色、人は黒)
 */
export function whiteMask(rgba: Uint8ClampedArray, width: number, height: number): Uint8Array {
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const luma = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
    mask[i] = luma > WHITE_THRESHOLD ? 1 : 0;
  }
  return mask;
}

/**
 * マスクの中の白い塊を探す (上下左右につながった画素を1つの塊とする)
 * @param maxY この行より下は見ない (省略時は全体)
 */
export function findBlobs(mask: Uint8Array, width: number, height: number, maxY = height): Blob[] {
  const seen = new Uint8Array(width * height);
  const blobs: Blob[] = [];
  const stack: number[] = [];
  for (let start = 0; start < width * maxY; start++) {
    if (!mask[start] || seen[start]) continue;
    seen[start] = 1;
    stack.push(start);
    let size = 0;
    let sumX = 0;
    let sumY = 0;
    while (stack.length > 0) {
      const p = stack.pop() as number;
      const x = p % width;
      const y = (p - x) / width;
      size++;
      sumX += x;
      sumY += y;
      const neighbors = [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, y > 0 ? p - width : -1, y < maxY - 1 ? p + width : -1];
      for (const q of neighbors) {
        if (q >= 0 && mask[q] && !seen[q]) {
          seen[q] = 1;
          stack.push(q);
        }
      }
    }
    if (size > MIN_BLOB_SIZE) blobs.push({ x: sumX / size, y: sumY / size, size });
  }
  return blobs;
}
