import { JEV_MODEL } from '../const/plausibility';
import { PROP_CRITERIA, RULER_LABELS, SITESWAP_JEV_MODEL, WINDOWS_ABOUT, WINDOWS_PER_REQUEST } from '../const/siteswap';
import type { ChoiceQuestion, JevRequest, NoulQuestion } from '../types';

export type PropQuestions = { prop: ChoiceQuestion };

/** 道具を Choice で聞く (ボールならサイトスワップ、ディアボロなら技の判定に進む) */
export function buildPropRequest(frames: string[]): JevRequest<PropQuestions> {
  return {
    model: JEV_MODEL,
    state: { frames },
    questions: {
      prop: {
        type: 'choice',
        instructions: 'state.frames は1本の動画から時間順に抜き出したフレームです。演者が操っている道具はどれですか',
        criteria: { ...PROP_CRITERIA },
      },
    },
  };
}

/** 質問のキー。窓の番号 (リクエスト内) と目盛りのラベルから作る */
export const windowQuestionKey = (index: number, label: string) => `w${index}_${label}`;

/** 縮尺 scale のときに聞く目盛りのラベル (数字 3〜scale) */
export const labelsForScale = (scale: number): string[] => RULER_LABELS.slice(0, scale - 2);

/**
 * 窓の残像を WINDOWS_PER_REQUEST 枚ずつに分け、窓ごと・線ごとに Noul で聞くリクエストを作る
 * 「どのサイトスワップか」は聞かない。照合はコードでやる
 */
export function buildWindowRequests(windows: string[], scale: number): JevRequest<Record<string, NoulQuestion>>[] {
  const labels = labelsForScale(scale);
  const about = `${WINDOWS_ABOUT}左端にラベル（${labels[0]}〜${labels[labels.length - 1]}）があります。`;
  const requests: JevRequest<Record<string, NoulQuestion>>[] = [];
  for (let start = 0; start < windows.length; start += WINDOWS_PER_REQUEST) {
    const chunk = windows.slice(start, start + WINDOWS_PER_REQUEST);
    const questions = Object.fromEntries(
      chunk.flatMap((_, k) =>
        labels.map((label) => [
          windowQuestionKey(k, label),
          {
            type: 'noul' as const,
            instructions: `\`state.windows[${k}]\` で、ラベル「${label}」の破線の上に、色の違う丸がほぼ同じ位置に重なって小さく固まっている（ボールがその高さで止まりかけている）`,
          },
        ])
      )
    );
    requests.push({ model: SITESWAP_JEV_MODEL, state: { about, windows: chunk }, questions });
  }
  return requests;
}
