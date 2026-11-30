import { createRequire } from 'node:module';
import fs from 'node:fs';
const NEXT = new URL('../../..', import.meta.url).pathname; // nextjs/
const require = createRequire(NEXT + '/package.json');
require('@next/env').loadEnvConfig(NEXT);
const { TypeSafeClient, Image } = require('@typesafe-ai/sdk');
const dir = process.argv[2];
const patterns = ['3','423','531','4','534','642','5','645','744'];
const COUNTS = ['3個','4個','5個','6個','7個'];
const client = new TypeSafeClient({ apiKey: process.env.JEV_API_KEY, timeout: 60000 });
const rotate = (a, k) => a.slice(k).concat(a.slice(0, k));
const rows = [];
for (const pat of patterns) {
  const frames = [0,1,2,3,4,5].map(i => Image.fromBase64(fs.readFileSync(`${dir}/${pat}_${i}.jpg`).toString('base64')));
  for (const k of [0, 2]) {
    const order = rotate(COUNTS, k);
    const res = await client.systemOne({
      model: 'jev-latest',
      state: { frames },
      questions: {
        count: {
          type: 'choice',
          instructions: 'state.frames は、棒人間がボールジャグリングをしている1本の動画から時間順に抜き出したフレームです。この演技で使われているボールは何個ですか',
          criteria: Object.fromEntries(order.map(c => [c, `ボールを${c}使ってジャグリングしている`])),
        },
      },
    }, { headers: { 'TypeSafe-Danger-Zone-Images': 'true' } });
    const a = res.answers.count;
    const probs = COUNTS.map(c => `${c}:${(a.probabilities[c]*100).toFixed(0)}%`).join(' ');
    rows.push({ pat, k, choice: a.choice, conf: a.confidence, probs, model: res.model });
    console.log(`${pat}\t並び${k}\t→ ${a.choice}\t(${probs})\tconf=${a.confidence?.toFixed?.(2)}\t${res.model}`);
  }
}
fs.writeFileSync(`${dir}/jev_count_results.json`, JSON.stringify(rows, null, 2));
