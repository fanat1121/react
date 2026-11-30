const { chromium } = require('@playwright/test');
const out = process.argv[2]; const patterns = process.argv.slice(3);
const FRAMES = +process.env.FRAMES, INTERVAL = +process.env.INTERVAL;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 2 });
  await p.goto('https://umejugg.com/siteswapmaster/simulation', { waitUntil: 'networkidle' });
  for (const pat of patterns) {
    await p.fill('#siteswapInput', pat); await p.press('#siteswapInput', 'Enter');
    await p.waitForTimeout(+process.env.WARMUP || 3000);
    const t0 = Date.now(), ts = [];
    for (let i = 0; i < FRAMES; i++) {
      const target = t0 + i * INTERVAL; const wait = target - Date.now(); if (wait > 0) await p.waitForTimeout(wait);
      ts.push(Date.now() - t0);
      await p.locator('#canvas').screenshot({ path: `${out}/${pat}_${i}.jpg`, type: 'jpeg', quality: 80 });
    }
    const gaps = ts.slice(1).map((t, i) => t - ts[i]);
    console.log(pat, 'span', ts.at(-1), 'ms, avg gap', Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length), 'max gap', Math.max(...gaps));
  }
  await b.close();
})();
