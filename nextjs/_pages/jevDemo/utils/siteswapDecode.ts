import {
  BEATS_PER_SECOND,
  FAR_BEATS,
  LIKELIHOOD_EPS,
  LOW_MARGIN,
  MAX_THROW,
  NEAR_BEATS,
  PHASE_STEP,
  RATE_FACTORS,
  RULER_LABELS,
} from '../const/siteswap';
import { enumerateSiteswaps, filterByScale } from './siteswapCandidates';
import type { ScaleInfo } from './siteswapCandidates';

/** 窓1枚ぶんの Jev の答え */
export type WindowJudgement = {
  /** 窓の中心 (動画の秒) */
  center: number;
  /** 目盛りのラベルごとの「頂点で止まりかけたボールがある」確率 */
  noul: Record<string, number>;
};

export type RankedSiteswap = {
  siteswap: string;
  /** 対数尤度。大きいほど Jev の答えと辻褄が合う */
  score: number;
};

export type SiteswapRanking = {
  candidateCount: number;
  ranking: RankedSiteswap[];
  /** 1位と2位の点差。候補が1つなら null */
  margin: number | null;
  /** 点差が小さく、人の確認が要る */
  isLowMargin: boolean;
};

/**
 * サイトスワップが Jev の答えとどれくらい辻褄が合うか (対数尤度)
 * 数字 n の投げは「投げた拍 + n/2」で頂点を迎える。頂点が来るはずの窓・線には log(p)、
 * 来ないはずの窓・線には log(1 − p) を足す。回転・拍の中の位置・拍の速さのずれは、一番合うものを探す
 */
export function siteswapLogLikelihood(siteswap: string, windows: WindowJudgement[]): number {
  const throws = [...siteswap].map(Number);
  const period = throws.length;
  const labels = Object.keys(windows[0]?.noul ?? {});
  let best = -Infinity;

  for (const factor of RATE_FACTORS) {
    const centers = windows.map((w) => w.center * BEATS_PER_SECOND * factor);
    const first = Math.floor(centers[0] - MAX_THROW);
    const last = Math.ceil(centers[centers.length - 1]);
    for (let rotation = 0; rotation < period; rotation++) {
      for (let phase = 0; phase < 1; phase += PHASE_STEP) {
        // 3 以上の投げだけが目盛りの線に頂点を作る (1 は手渡し、2 は持ったまま)
        const apexes: { n: number; t: number }[] = [];
        for (let beat = first; beat <= last; beat++) {
          const n = throws[(((beat + rotation) % period) + period) % period];
          if (n >= 3) apexes.push({ n, t: beat + phase + n / 2 });
        }
        let score = 0;
        windows.forEach((window, i) => {
          for (const label of labels) {
            const n = RULER_LABELS.indexOf(label as (typeof RULER_LABELS)[number]) + 3;
            let distance = Infinity;
            for (const apex of apexes) {
              if (apex.n === n) distance = Math.min(distance, Math.abs(apex.t - centers[i]));
            }
            const p = window.noul[label];
            if (distance <= NEAR_BEATS) score += Math.log(p + LIKELIHOOD_EPS);
            else if (distance > FAR_BEATS) score += Math.log(1 - p + LIKELIHOOD_EPS);
          }
        });
        best = Math.max(best, score);
      }
    }
  }
  return best;
}

/** ボール数と縮尺に合う候補を全部挙げ、Jev の答えと照合して順位を付ける */
export function rankSiteswaps(windows: WindowJudgement[], balls: number, scale: ScaleInfo, size: number): SiteswapRanking {
  const candidates = filterByScale(enumerateSiteswaps(balls), scale);
  const ranked = candidates
    .map((siteswap) => ({ siteswap, score: siteswapLogLikelihood(siteswap, windows) }))
    .sort((a, b) => b.score - a.score);
  const margin = ranked.length >= 2 ? ranked[0].score - ranked[1].score : null;
  return {
    candidateCount: candidates.length,
    ranking: ranked.slice(0, size),
    margin,
    isLowMargin: margin !== null && margin < LOW_MARGIN,
  };
}
