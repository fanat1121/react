/** 残像の色: 窓の中で最初のフレームが青、最後のフレームが赤 */
const HUE_FIRST = 0.66;
const SATURATION = 0.9;
const VALUE = 1;

/** HSV (各 0〜1) を RGB (各 0〜255) にする。測定に使ったスクリプト (Python の colorsys + int) と同じく切り捨てる */
export function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - s * f);
  const t = v * (1 - s * (1 - f));
  const [r, g, b] = [
    [v, t, p],
    [q, v, p],
    [p, v, t],
    [p, q, v],
    [t, p, v],
    [v, p, q],
  ][((i % 6) + 6) % 6];
  return [Math.floor(r * 255), Math.floor(g * 255), Math.floor(b * 255)];
}

/** 窓の中の j 番目 (全 count 枚) のフレームの色 */
export function trailColor(j: number, count: number): [number, number, number] {
  const hue = HUE_FIRST * (1 - j / Math.max(1, count - 1));
  return hsvToRgb(hue, SATURATION, VALUE);
}
