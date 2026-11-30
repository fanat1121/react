import { createRequire } from 'node:module';
import fs from 'node:fs';
const NEXT = new URL('../../..', import.meta.url).pathname; // nextjs/
const require = createRequire(NEXT + '/package.json');
require('@next/env').loadEnvConfig(NEXT);
const { TypeSafeClient, Image } = require('@typesafe-ai/sdk');
const dir = process.argv[2];
const PATS = process.argv.slice(3);
const MODEL = 'jev-1.14.0';
// 線ラベルと投げの数字の対応（コードだけが持つ。Jev には数字を見せない）
const LINES = { A: 3, B: 4, C: 5, D: 6, E: 7, F: 8, G: 9 };
const questions = {
  ...Object.fromEntries(Object.keys(LINES).map((l) => [l, { type: 'noul',
    instructions: `\`state.trail\` に、一番高いところ（頂点）がラベル「${l}」の破線のすぐ近くにある弧の軌道がある` }])),
  band: { type: 'noul', instructions: '`state.trail` に、演者の手の高さで左右の手の間を横に渡る、低く平らな軌道がある' },
};
const expected = (ss) => {
  const t = [...ss].map(Number);
  return { ...Object.fromEntries(Object.entries(LINES).map(([l, n]) => [l, t.includes(n)])), band: t.includes(1) };
};
const client = new TypeSafeClient({ apiKey: process.env.JEV_API_KEY, timeout: 90000 });
const rows = [];
for (const pat of PATS) {
  const trail = Image.fromBase64(fs.readFileSync(`${dir}/${pat}.jpg`).toString('base64'));
  for (const run of [1, 2]) {
    const res = await client.systemOne({
      model: MODEL,
      state: {
        about: '`trail` は、棒人間がボールジャグリングをしている約3秒の動画を1枚に重ねた残像画像です。丸はボールの位置で、色は時刻を表します（青が古く、緑・黄を経て赤が新しい）。水平の破線は高さの目盛りで、左端にラベル（A〜G）があります。',
        trail,
      },
      questions,
    }, { headers: { 'TypeSafe-Danger-Zone-Images': 'true' } });
    const exp = expected(pat);
    const noul = Object.fromEntries(Object.keys(questions).map((k) => [k, res.answers[k].noul]));
    rows.push({ pat, run, noul, exp });
    const cells = Object.keys(questions).map((k) => `${k}${exp[k] ? '●' : '·'}${noul[k].toFixed(2)}${(noul[k] > 0.5) === exp[k] ? '' : '✗'}`);
    console.log(`${pat.padEnd(6)}#${run} ${cells.join(' ')}`);
  }
}
fs.writeFileSync(`${dir}/jev_ruler_results.json`, JSON.stringify(rows, null, 2));
