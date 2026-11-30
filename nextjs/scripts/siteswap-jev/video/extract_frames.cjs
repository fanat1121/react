// mp4 からフレームを JPEG で書き出す
// 画面に組み込むときと同じく、ブラウザの <video> をシークして <canvas> に描く
// （Playwright 同梱の Chromium は H.264 を再生できないので、インストール済みの Chrome を使う）
//
// 使い方: node extract_frames.cjs <動画のフォルダ> <出力先> <サイトスワップ...>
// 出力: <出力先>/<パターン>_<連番>.jpg と <パターン>_times.json（各フレームの秒）
const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');

const FPS = 30;
const JPEG_QUALITY = 0.9;

async function main() {
  const [videoDir, outDir, ...patterns] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage();

  for (const pattern of patterns) {
    const src = 'file://' + path.resolve(videoDir, `${pattern}.mp4`);
    await page.goto('file://' + path.resolve(__dirname, 'blank.html'));
    const frames = await page.evaluate(
      async ({ src, fps, quality }) => {
        const video = document.createElement('video');
        video.muted = true;
        video.src = src;
        await new Promise((resolve, reject) => {
          video.onloadedmetadata = resolve;
          video.onerror = () => reject(new Error('動画を読み込めません'));
        });
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext('2d');
        const out = [];
        for (let k = 0; (k + 0.5) / fps < video.duration; k++) {
          const time = (k + 0.5) / fps;
          await new Promise((resolve) => {
            video.onseeked = resolve;
            video.currentTime = time;
          });
          context.drawImage(video, 0, 0);
          out.push({ time, data: canvas.toDataURL('image/jpeg', quality) });
        }
        return out;
      },
      { src, fps: FPS, quality: JPEG_QUALITY }
    );
    frames.forEach((f, i) =>
      fs.writeFileSync(path.join(outDir, `${pattern}_${i}.jpg`), Buffer.from(f.data.split(',')[1], 'base64'))
    );
    fs.writeFileSync(path.join(outDir, `${pattern}_times.json`), JSON.stringify(frames.map((f) => f.time)));
    console.log(`${pattern}: ${frames.length}フレーム`);
  }
  await browser.close();
}

main();
