import { MAX_PERIOD, MAX_THROW, MIN_SCALE_THROW } from '../const/siteswap';

/** 成立するサイトスワップか (どの拍にも、ちょうど1個のボールが落ちてくる) */
export function isValidSiteswap(throws: number[]): boolean {
  const period = throws.length;
  return new Set(throws.map((n, i) => (n + i) % period)).size === period;
}

/** 同じ並びの繰り返し (例: 3333 = 3) ではないか */
function isMinimalPeriod(throws: number[]): boolean {
  for (let p = 1; p < throws.length; p++) {
    if (throws.length % p === 0 && throws.every((n, i) => n === throws[i % p])) return false;
  }
  return true;
}

/** 回転したものは同じパターンなので、辞書順で最大の回転に揃える (531 / 315 / 153 → 531) */
export function canonicalSiteswap(throws: number[]): string {
  return throws
    .map((_, r) => throws.slice(r).concat(throws.slice(0, r)).join(''))
    .sort()
    .at(-1) as string;
}

/** ボール数が合い、周期と投げの数字が上限以内のサイトスワップを全部挙げる */
export function enumerateSiteswaps(balls: number, maxPeriod = MAX_PERIOD, maxThrow = MAX_THROW): string[] {
  const found = new Set<string>();
  for (let period = 1; period <= maxPeriod; period++) {
    const throws = Array<number>(period).fill(0);
    const visit = (i: number, sum: number) => {
      if (i === period) {
        if (sum === balls * period && isValidSiteswap(throws) && isMinimalPeriod(throws)) {
          found.add(canonicalSiteswap(throws));
        }
        return;
      }
      for (let n = 0; n <= maxThrow; n++) {
        throws[i] = n;
        visit(i + 1, sum + n);
      }
    };
    visit(0, 0);
  }
  return [...found];
}

export type ScaleInfo = {
  /** 縮尺の基準になる一番高い投げ (最小5) */
  scale: number;
  /** 画面の上端まで上がる投げがあったか */
  reachesTop: boolean;
};

/**
 * 縮尺に合う候補だけに絞る
 * 上端まで上がる投げがあれば、一番高い投げ = scale。なければ一番高い投げは 4 以下
 */
export function filterByScale(candidates: string[], { scale, reachesTop }: ScaleInfo): string[] {
  return candidates.filter((siteswap) => {
    const max = Math.max(...[...siteswap].map(Number));
    return reachesTop ? max === scale : max < MIN_SCALE_THROW;
  });
}
