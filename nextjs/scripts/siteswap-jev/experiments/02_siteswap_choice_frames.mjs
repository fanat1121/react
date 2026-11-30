import { createRequire } from 'node:module';
import fs from 'node:fs';
const NEXT = new URL('../../..', import.meta.url).pathname; // nextjs/
const require = createRequire(NEXT + '/package.json');
require('@next/env').loadEnvConfig(NEXT);
const { TypeSafeClient, Image } = require('@typesafe-ai/sdk');
const dir = process.argv[2]; const N = +process.env.N; const STEP = +process.env.STEP; const ONLY = process.env.ONLY;
const CANDIDATES = {
  3: {
    '3': 'すべての投げが同じ高さで、左右の手の間を交差して行き来する',
    '423': '同じ手に戻るやや高い投げ、手に持ったまま投げない拍、通常の高さで交差する投げ、の3つが繰り返される',
    '441': '同じ手に戻るやや高い投げが2回続き、そのあと手から反対の手へ低く横に渡す',
    '531': '高く交差する投げ、通常の高さで交差する投げ、手から反対の手へ低く横に渡す投げ、の3種類の高さが繰り返される',
    '51': 'とても高く交差する投げと、手から反対の手へ低く横に渡す投げが交互に繰り返される',
  },
  4: {
    '4': 'すべての投げが同じ高さで、どの投げも投げた手と同じ手に戻る（左右の手が別々に投げる）',
    '534': '高く交差する投げ、同じ手に戻るやや高い投げ、通常の高さで交差する投げ、の3つが繰り返される',
    '642': 'とても高く同じ手に戻る投げ、同じ手に戻るやや高い投げ、手に持ったまま投げない拍、の3つが繰り返される',
    '741': '最も高く交差する投げ、同じ手に戻るやや高い投げ、手から反対の手へ低く横に渡す投げ、の3つが繰り返される',
  },
};
const TESTS = [
  ['3',3,true],['423',3,true],['441',3,true],['531',3,true],['51',3,true],['522',3,false],['612',3,false],
  ['4',4,true],['534',4,true],['642',4,true],['741',4,true],['633',4,false],['552',4,false],
];
const client = new TypeSafeClient({ apiKey: process.env.JEV_API_KEY, timeout: 90000 });
const rotate = (a, k) => a.slice(k).concat(a.slice(0, k));
const rows = [];
for (const [pat, balls, inSet] of TESTS.filter(t => !ONLY || String(t[1]) === ONLY)) {
  const frames = [...Array(N).keys()].map(i => ({ seconds: +(i * STEP).toFixed(1), image: Image.fromBase64(fs.readFileSync(`${dir}/${pat}_${i}.jpg`).toString("base64")) }));
  const names = Object.keys(CANDIDATES[balls]);
  for (const k of [0, 2]) {
    const order = rotate(names, k);
    const candidates = Object.fromEntries(order.map(n => [n, CANDIDATES[balls][n]]));
    const res = await client.systemOne({
      model: 'jev-latest',
      state: {
        about: `state.frames は、棒人間がボール${balls}個でジャグリングしている1本の動画から、${STEP}秒おきに時間順に抜き出したフレームです。seconds は動画の先頭からの経過秒`,
        frames,
        candidates,
      },
      questions: {
        inSet: { type: 'noul', instructions: 'state.frames の演技のパターンは、state.candidates に説明されているパターンのどれかに当てはまる' },
        pattern: { type: 'choice', instructions: 'state.frames の演技のパターンはどれですか', criteria: candidates },
      },
    }, { headers: { 'TypeSafe-Danger-Zone-Images': 'true' } });
    const { inSet: n, pattern: c } = res.answers;
    const probs = names.map(x => `${x}:${(c.probabilities[x]*100).toFixed(0)}%`).join(' ');
    rows.push({ pat, balls, inSet, k, noul: n.noul, choice: c.choice, conf: c.confidence, probabilities: c.probabilities, model: res.model });
    console.log(`${pat}\t${inSet ? '候補内' : '候補外'}\t並び${k}\tnoul=${n.noul.toFixed(2)}\t→ ${c.choice}\t(${probs})\tconf=${c.confidence.toFixed(2)}`);
  }
}
fs.writeFileSync(`${dir}/jev_siteswap_results_${N}f.json`, JSON.stringify(rows, null, 2));
