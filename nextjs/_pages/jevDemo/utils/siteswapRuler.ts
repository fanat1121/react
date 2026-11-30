import {
  BEATS_PER_SECOND,
  HAND_Y,
  MIN_SCALE_THROW,
  RISE,
  RULER_LABELS,
  WINDOW_COUNT,
  WINDOW_HALF_BEATS,
  WINDOW_START_SECONDS,
  WINDOW_STEP_BEATS,
} from '../const/siteswap';

/** 数字 n の投げの頂点の高さ (シミュレーターの座標。上が 0) */
export function apexY(throwHeight: number, scale: number): number {
  const m = Math.max(scale, MIN_SCALE_THROW);
  return HAND_Y - (RISE * throwHeight * throwHeight) / (m * m);
}

export type RulerLine = {
  label: string;
  throwHeight: number;
  y: number;
};

/** 縮尺 scale のときの目盛り (数字 3〜scale の頂点の高さ) */
export function rulerLines(scale: number): RulerLine[] {
  const lines: RulerLine[] = [];
  for (let n = 3; n <= scale; n++) {
    lines.push({ label: RULER_LABELS[n - 3], throwHeight: n, y: apexY(n, scale) });
  }
  return lines;
}

/** 窓の中心 (秒) */
export function windowCenters(): number[] {
  return Array.from({ length: WINDOW_COUNT }, (_, k) => WINDOW_START_SECONDS + (k * WINDOW_STEP_BEATS) / BEATS_PER_SECOND);
}

/** 窓に入るフレームの番号 (中心から ±0.3拍) */
export function framesInWindow(frameTimes: number[], center: number): number[] {
  const half = WINDOW_HALF_BEATS / BEATS_PER_SECOND;
  return frameTimes.flatMap((t, i) => (Math.abs(t - center) <= half ? [i] : []));
}
