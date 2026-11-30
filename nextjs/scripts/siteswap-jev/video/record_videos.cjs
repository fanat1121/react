// シミュレーターの「動画を保存」ボタンで、ユーザーがアップロードするのと同じ mp4 を作る
// 縮尺の固定や拍の時計の読み取りはしない（アップロードされた動画から判定できるかを確かめるため）
//
// 使い方: node record_videos.cjs <出力先> <サイトスワップ...>
// 出力: <出力先>/<パターン>.mp4
const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');

const SIMULATOR_URL = 'https://umejugg.com/siteswapmaster/simulation';
/** パターンを切り替えてから録画を始めるまでの待ち時間（立ち上がりを避ける） */
const WARMUP_MS = 3000;
const RECORD_TIMEOUT_MS = 60000;

async function main() {
  const [outDir, ...patterns] = process.argv.slice(2);
  if (!outDir || patterns.length === 0) {
    console.error('使い方: node record_videos.cjs <出力先> <サイトスワップ...>');
    process.exit(1);
  }
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ acceptDownloads: true });
  await page.goto(SIMULATOR_URL, { waitUntil: 'networkidle' });

  for (const pattern of patterns) {
    await page.fill('#siteswapInput', pattern);
    await page.press('#siteswapInput', 'Enter');
    await page.waitForTimeout(WARMUP_MS);
    const download = page.waitForEvent('download', { timeout: RECORD_TIMEOUT_MS });
    await page.locator('.canvas-recorder__button').click();
    await (await download).saveAs(path.join(outDir, `${pattern}.mp4`));
    console.log(`${pattern}: 録画しました`);
  }
  await browser.close();
}

main();
