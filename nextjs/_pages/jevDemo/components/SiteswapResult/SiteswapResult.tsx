import { ProbabilityBars } from '../ProbabilityBars/ProbabilityBars';
import { toPercent } from '../../utils/percent';
import styles from './SiteswapResult.module.scss';
import type { PropJudgeResponse, SiteswapJudgeResponse } from '../../types';

type SiteswapResultProps = {
  prop: PropJudgeResponse;
  result: SiteswapJudgeResponse;
};

const SCORE_DIGITS = 1;
const MIN_SCALE_THROW = 5;

export const SiteswapResult: React.FC<SiteswapResultProps> = ({ prop, result }) => {
  const { siteswap, ranking, margin, isLowMargin, balls, scale, reachesTop, candidateCount } = result;
  const best = ranking[0]?.score ?? 0;

  return (
    <section className={styles.result} aria-label="サイトスワップの判定結果">
      <div className={styles.hero}>
        <p className={styles.heroLabel}>サイトスワップ</p>
        <p className={styles.heroValue}>{siteswap || '—'}</p>
        {isLowMargin && margin !== null && (
          <p className={styles.lowMargin}>
            2位「{ranking[1]?.siteswap}」との点差が {margin.toFixed(SCORE_DIGITS)} しかありません。目で確認してください
          </p>
        )}
      </div>

      <dl className={styles.facts}>
        <div>
          <dt>ボール数（コードで数えた）</dt>
          <dd>{balls}個</dd>
        </div>
        <div>
          <dt>一番高い投げ（コードで縮尺から推定）</dt>
          <dd>{reachesTop ? scale : `${MIN_SCALE_THROW - 1} 以下`}</dd>
        </div>
        <div>
          <dt>照合した候補（周期5以下・数字9以下）</dt>
          <dd>{candidateCount}件</dd>
        </div>
      </dl>

      <table className={styles.ranking}>
        <caption>候補との照合（点数は Jev の確率との辻褄。大きいほど合う）</caption>
        <thead>
          <tr>
            <th scope="col">順位</th>
            <th scope="col">サイトスワップ</th>
            <th scope="col">点数</th>
            <th scope="col">1位との差</th>
          </tr>
        </thead>
        <tbody>
          {ranking.map((entry, i) => (
            <tr key={entry.siteswap} className={i === 0 ? styles.top : undefined}>
              <td>{i + 1}</td>
              <td>{entry.siteswap}</td>
              <td>{entry.score.toFixed(SCORE_DIGITS)}</td>
              <td>{i === 0 ? '—' : (best - entry.score).toFixed(SCORE_DIGITS)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <ProbabilityBars
        title={`道具の判定（confidence ${toPercent(prop.confidence)}）`}
        items={prop.guesses.map((guess) => ({
          label: guess.label,
          value: guess.probability,
          highlighted: guess.label === prop.prop,
        }))}
      />
    </section>
  );
};
