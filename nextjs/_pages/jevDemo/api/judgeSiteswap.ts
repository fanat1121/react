import { BALL_PROP, RANKING_SIZE, WINDOWS_PER_REQUEST } from '../const/siteswap';
import { buildPropRequest, buildWindowRequests, labelsForScale, windowQuestionKey } from '../utils/buildSiteswapRequest';
import { rankSiteswaps } from '../utils/siteswapDecode';
import type { JevClient } from './jevClient';
import type { PropJudgeResponse, SiteswapJudgeResponse } from '../types';
import type { SiteswapRequest } from '../schemas/schema';
import type { WindowJudgement } from '../utils/siteswapDecode';

/** 道具を判定する。ボールならサイトスワップの判定に進む */
export async function judgeProp(client: JevClient, frames: string[]): Promise<PropJudgeResponse> {
  const { answers } = await client.systemOne(buildPropRequest(frames));
  const { choice, probabilities, confidence } = answers.prop;
  return {
    prop: choice,
    isBall: choice === BALL_PROP,
    confidence,
    guesses: Object.entries(probabilities)
      .map(([label, probability]) => ({ label, probability }))
      .sort((a, b) => b.probability - a.probability),
  };
}

/**
 * 窓の残像ごとに Jev に頂点の位置を聞き、候補と照合してサイトスワップを決める
 * ボール数と縮尺はブラウザ側のコードで求めた値を使う
 */
export async function judgeSiteswap(client: JevClient, request: SiteswapRequest): Promise<SiteswapJudgeResponse> {
  const { windows, centers, balls, scale, reachesTop } = request;
  const labels = labelsForScale(scale);

  // 互いに依存しないので並列に送る
  const responses = await Promise.all(buildWindowRequests(windows, scale).map((r) => client.systemOne(r)));
  const judgements: WindowJudgement[] = centers.map((center, i) => {
    const { answers } = responses[Math.floor(i / WINDOWS_PER_REQUEST)];
    const k = i % WINDOWS_PER_REQUEST;
    return { center, noul: Object.fromEntries(labels.map((label) => [label, answers[windowQuestionKey(k, label)].noul])) };
  });

  const result = rankSiteswaps(judgements, balls, { scale, reachesTop }, RANKING_SIZE);
  return {
    balls,
    scale,
    reachesTop,
    siteswap: result.ranking[0]?.siteswap ?? '',
    ranking: result.ranking,
    candidateCount: result.candidateCount,
    margin: result.margin,
    isLowMargin: result.isLowMargin,
    windows: judgements,
  };
}
