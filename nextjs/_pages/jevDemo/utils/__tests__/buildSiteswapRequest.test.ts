import { describe, it, expect } from 'vitest';
import { buildPropRequest, buildWindowRequests, labelsForScale, windowQuestionKey } from '../buildSiteswapRequest';

const IMAGE = 'data:image/jpeg;base64,AAAA';

describe('buildPropRequest', () => {
  it('ディアボロとボールの2択を Choice で聞く', () => {
    const request = buildPropRequest([IMAGE, IMAGE]);
    expect(request.state).toEqual({ frames: [IMAGE, IMAGE] });
    expect(Object.keys(request.questions.prop.criteria)).toEqual(['ディアボロ', 'ボール']);
  });
});

describe('labelsForScale', () => {
  it('数字 3〜縮尺 のラベルを返す', () => {
    expect(labelsForScale(5)).toEqual(['A', 'B', 'C']);
    expect(labelsForScale(9)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
  });
});

describe('buildWindowRequests', () => {
  it('窓を8枚ずつに分け、窓ごと・線ごとに Noul を1問ずつ作る', () => {
    const requests = buildWindowRequests(Array(33).fill(IMAGE), 5);
    expect(requests).toHaveLength(5);
    expect(requests[0].model).toBe('jev-1.14.0');
    expect(requests[0].state.windows).toHaveLength(8);
    expect(requests[4].state.windows).toHaveLength(1);
    expect(Object.keys(requests[0].questions)).toHaveLength(8 * 3);
    expect(requests[4].questions[windowQuestionKey(0, 'C')].type).toBe('noul');
    expect(requests[4].questions[windowQuestionKey(0, 'C')].instructions).toContain('`state.windows[0]`');
  });
});
