// サイトスワップマスターのシミュレーターを撮影する
// - 縮尺を「一番大きい数字 = FIX」に固定する（固定カメラで撮った状況にそろえる）
// - 再生を遅くし、各フレームに拍の時計（animation.sumTime）を記録する
//
// 使い方: node capture.cjs <出力先> <サイトスワップ...>
//   例: node capture.cjs out/frames 3 531 97531
// 出力: <出力先>/<パターン>_<連番>.jpg と <パターン>_beats.json（各フレームの拍）
const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');

const SIMULATOR_URL = 'https://umejugg.com/siteswapmaster/simulation';
/** 縮尺を決める「一番大きい数字」。頂点の高さが全パターンで共通になる */
const FIX = 9;
/** 再生速度（スライダーの値。100 が標準、50 で約4倍遅い） */
const SPEED = Number(process.env.SPEED ?? 50);
/** この拍を過ぎてから撮り始める（立ち上がりの不安定な区間を避ける） */
const START_BEAT = 15;
/** 何拍ぶん撮るか */
const SPAN_BEATS = Number(process.env.SPAN ?? 9);

async function main() {
  const [outDir, ...patterns] = process.argv.slice(2);
  if (!outDir || patterns.length === 0) {
    console.error('使い方: node capture.cjs <出力先> <サイトスワップ...>');
    process.exit(1);
  }
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 2 });
  await page.goto(SIMULATOR_URL, { waitUntil: 'networkidle' });

  // 縮尺計算 (state.createIniAnimeData) に渡る最大値を FIX 以上に差し替える
  await page.evaluate((fix) => {
    const original = state.createIniAnimeData.bind(state);
    state.createIniAnimeData = function () {
      const real = this.patternData.maxHeight;
      this.patternData.maxHeight = Math.max(real, fix);
      try {
        original();
      } finally {
        this.patternData.maxHeight = real;
      }
    };
  }, FIX);

  await page.$eval(
    '#viewSpeed',
    (el, value) => {
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    },
    SPEED
  );

  for (const pattern of patterns) {
    await page.fill('#siteswapInput', pattern);
    await page.press('#siteswapInput', 'Enter');
    await page.waitForFunction((beat) => animation.sumTime > beat, START_BEAT, { timeout: 120000, polling: 100 });

    const beats = [];
    const begin = await page.evaluate(() => animation.sumTime);
    for (let i = 0; ; i++) {
      const before = await page.evaluate(() => animation.sumTime);
      if (before - begin > SPAN_BEATS) break;
      await page.locator('#canvas').screenshot({ path: path.join(outDir, `${pattern}_${i}.jpg`), type: 'jpeg', quality: 85 });
      const after = await page.evaluate(() => animation.sumTime);
      beats.push((before + after) / 2);
    }
    fs.writeFileSync(path.join(outDir, `${pattern}_beats.json`), JSON.stringify(beats));
    const perBeat = beats.length / (beats.at(-1) - beats[0]);
    console.log(`${pattern}: ${beats.length}フレーム、拍 ${beats[0].toFixed(2)}〜${beats.at(-1).toFixed(2)}（1拍あたり ${perBeat.toFixed(1)}フレーム）`);
  }
  await browser.close();
}

main();
