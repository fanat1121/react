import { CURVATURE_BY_SCALE, CURVATURE_SPAN, MIN_SCALE_THROW, TOP_APEX_Y } from '../const/siteswap';
import type { ScaleInfo } from './siteswapCandidates';

/** 前後で高さが大きく違うものは別のボールに乗り換えているので使わない、の判定に使う */
const SWITCH_TOLERANCE_RATIO = 0.5;
const SWITCH_TOLERANCE_PX = 3;
/** 前後のフレームがここより下なら、頂点付近を追えていない */
const TRACK_BOTTOM = 200;

export type ScaleEstimate = ScaleInfo & {
  /** 頂点付近の曲がり具合 (ピクセル/フレーム²)。上端まで上がる投げがなければ null */
  curvature: number | null;
};

/**
 * 縮尺 (一番高い投げ M) を求める
 * シミュレーターは M の頂点が画面の上端に来るように縮尺を変える。滞空時間が長いのに同じ高さしか上がらないので、
 * M が大きいほど頂点付近の曲がり具合が小さくなる。それを実測の代表値と比べて M を決める
 *
 * @param topYs フレームごとの、一番上にあるボールの高さ (ボールがなければ Infinity)
 */
export function estimateScale(topYs: number[]): ScaleEstimate {
  const k = CURVATURE_SPAN;
  const estimates: number[] = [];
  for (let t = k; t < topYs.length - k; t++) {
    const y = topYs[t];
    if (y >= TOP_APEX_Y || y > Math.min(...topYs.slice(t - k, t + k + 1))) continue;
    const before = topYs[t - k];
    const after = topYs[t + k];
    const rise = before + after - 2 * y;
    if (Math.max(before, after) < TRACK_BOTTOM && Math.abs(before - after) < SWITCH_TOLERANCE_RATIO * rise + SWITCH_TOLERANCE_PX) {
      estimates.push(rise / (2 * k * k));
    }
  }
  if (estimates.length === 0) return { scale: MIN_SCALE_THROW, reachesTop: false, curvature: null };

  // 別のボールと取り違えると小さく出るので、最大値を使う
  const curvature = Math.max(...estimates);
  const scale = Number(
    Object.entries(CURVATURE_BY_SCALE).reduce((best, [m, c]) =>
      Math.abs(Math.log(curvature / c)) < Math.abs(Math.log(curvature / best[1])) ? [m, c] : best
    )[0]
  );
  return { scale, reachesTop: true, curvature };
}
