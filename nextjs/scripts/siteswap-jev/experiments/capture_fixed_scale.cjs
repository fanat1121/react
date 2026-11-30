// 縮尺を「一番大きい数字=FIX」に固定して撮る（固定カメラで撮った状況にそろえる）
const { chromium } = require('@playwright/test');
const out = process.argv[2]; const patterns = process.argv.slice(3);
const FRAMES = +process.env.FRAMES || 30, INTERVAL = +process.env.INTERVAL || 100, WARMUP = +process.env.WARMUP || 6000, FIX = +process.env.FIX || 9;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 2 });
  await p.goto('https://umejugg.com/siteswapmaster/simulation', { waitUntil: 'networkidle' });
  await p.evaluate((fix) => {
    const orig = state.createIniAnimeData.bind(state);
    state.createIniAnimeData = function () {
      const real = this.patternData.maxHeight;
      this.patternData.maxHeight = Math.max(real, fix);
      try { orig(); } finally { this.patternData.maxHeight = real; }
    };
  }, FIX);
  for (const pat of patterns) {
    await p.fill('#siteswapInput', pat); await p.press('#siteswapInput', 'Enter');
    await p.waitForTimeout(WARMUP);
    const t0 = Date.now();
    for (let i = 0; i < FRAMES; i++) {
      const wait = t0 + i * INTERVAL - Date.now(); if (wait > 0) await p.waitForTimeout(wait);
      await p.locator('#canvas').screenshot({ path: `${out}/${pat}_${i}.jpg`, type: 'jpeg', quality: 85 });
    }
    console.log('captured', pat, 'maxnum=', await p.evaluate(() => state.maxnum));
  }
  await b.close();
})();
