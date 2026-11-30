import { createRequire } from 'node:module';
import fs from 'node:fs';
const NEXT = new URL('../../..', import.meta.url).pathname; // nextjs/
const require = createRequire(NEXT + '/package.json');
require('@next/env').loadEnvConfig(NEXT);
const { TypeSafeClient, Image } = require('@typesafe-ai/sdk');
const dir = process.argv[2];

// 特徴はサイトスワップの数字からコードで決める（Jev には数字を見せない）
const FEATURES = {
  high:   { label: '高い投げ(5以上)', fromSiteswap: (t) => t.some((v) => v >= 5),
            q: '`state.trail` に、画像の上端付近まで届く、とても高い軌道がある' },
  column: { label: '同じ手に戻る(4以上の偶数)', fromSiteswap: (t) => t.some((v) => v >= 4 && v % 2 === 0),
            q: '`state.trail` に、演者の左右それぞれの手の真上へまっすぐ縦に伸びる、柱のような軌道がある' },
  band:   { label: '手渡し(1)', fromSiteswap: (t) => t.includes(1),
            q: '`state.trail` に、腰の高さで左右の手の間を横切る、低く平らな帯のような軌道がある' },
  cross:  { label: '低い交差(3)', fromSiteswap: (t) => t.includes(3),
            q: '`state.trail` に、頭の高さまでしか上がらない低い弧で左右の手の間を交差する、輪や8の字のような軌道がある' },
};
const KEYS = Object.keys(FEATURES);
const expected = (ss) => Object.fromEntries(KEYS.map((k) => [k, FEATURES[k].fromSiteswap([...ss].map(Number))]));
const REGISTERED = { 3: ['3', '423', '441', '531', '51'], 4: ['4', '534', '642', '741'] };
const TESTS = [['3',3],['423',3],['441',3],['531',3],['51',3],['522',3],['612',3],['4',4],['534',4],['642',4],['741',4],['633',4],['552',4]];
const YES = 0.7, NO = 0.3;

const client = new TypeSafeClient({ apiKey: process.env.JEV_API_KEY, timeout: 90000 });
const rows = [];
let featOk = 0, featTotal = 0;
for (const [pat, balls] of TESTS) {
  const trail = Image.fromBase64(fs.readFileSync(`${dir}/${pat}.jpg`).toString('base64'));
  for (const run of [1, 2]) {
    const res = await client.systemOne({
      model: 'jev-latest',
      state: {
        about: '`trail` は、棒人間がボールジャグリングをしている約3秒の動画を1枚に重ねた残像画像です。丸はボールの位置で、色は時刻を表します（青が古く、緑・黄を経て赤が新しい）。棒人間は動画の中ほどの姿です',
        trail,
      },
      questions: Object.fromEntries(KEYS.map((k) => [k, { type: 'noul', instructions: FEATURES[k].q }])),
    }, { headers: { 'TypeSafe-Danger-Zone-Images': 'true' } });
    const exp = expected(pat);
    const got = {}, cells = [];
    for (const k of KEYS) {
      const p = res.answers[k].noul;
      got[k] = p > YES ? true : p < NO ? false : null; // null = 保留
      const ok = got[k] === exp[k];
      featTotal++; if (ok) featOk++;
      cells.push(`${k}=${p.toFixed(2)}${ok ? '✓' : got[k] === null ? '?' : '✗'}(正解${exp[k] ? 'Y' : 'N'})`);
    }
    // コードで登録済みパターンと照合する
    const matches = REGISTERED[balls].filter((c) => KEYS.every((k) => got[k] === expected(c)[k]));
    const verdict = got && KEYS.some((k) => got[k] === null) ? '保留' : matches.length ? matches.join('/') : '未分類';
    const truth = REGISTERED[balls].filter((c) => KEYS.every((k) => expected(c)[k] === exp[k]));
    const ideal = truth.length ? truth.join('/') : '未分類';
    rows.push({ pat, balls, run, noul: Object.fromEntries(KEYS.map((k) => [k, res.answers[k].noul])), verdict, ideal });
    console.log(`${pat}\t#${run}\t${cells.join(' ')}\t→ ${verdict}\t(理想: ${ideal})`);
  }
}
console.log(`特徴の正答: ${featOk}/${featTotal}`);
fs.writeFileSync(`${dir}/jev_features_results.json`, JSON.stringify(rows, null, 2));
