'use client';

import { useCallback } from 'react';
import {
  ANALYSIS_FPS,
  ASPECT_TOLERANCE,
  BALL_COUNT_SAMPLE_STEP,
  MIN_DURATION_SECONDS,
  SCALE_SEARCH_BOTTOM,
  SIMULATOR_HEIGHT,
  SIMULATOR_WIDTH,
  WINDOW_JPEG_QUALITY,
  WINDOW_UPSCALE,
} from '../const/siteswap';
import { findBlobs, whiteMask } from '../utils/ballBlobs';
import { framesInWindow, rulerLines, windowCenters } from '../utils/siteswapRuler';
import { estimateScale } from '../utils/siteswapScale';
import { trailColor } from '../utils/trailColor';
import type { SiteswapMeasurements } from '../types';

export type SiteswapAnalysis = SiteswapMeasurements & {
  /** 窓の残像 (目盛り付きの JPEG data URL) */
  windows: string[];
  /** 窓の中心 (秒) */
  centers: number[];
};

// 目盛りの描き方 (測定に使ったスクリプトと同じ見た目にする)
const DASH_START_X = 60;
const DASH_STEP = 16;
const DASH_LENGTH = 8;
const DASH_WIDTH = 2;
const LABEL_X = 10;
const LABEL_OFFSET_Y = 15;
const LABEL_FONT = 'bold 26px sans-serif';
const RULER_COLOR = '#ffffff';

function waitFor(video: HTMLVideoElement, event: 'loadedmetadata' | 'seeked') {
  return new Promise<void>((resolve, reject) => {
    const onDone = () => {
      video.removeEventListener('error', onError);
      resolve();
    };
    const onError = () => {
      video.removeEventListener(event, onDone);
      reject(new Error('動画を読み込めませんでした'));
    };
    video.addEventListener(event, onDone, { once: true });
    video.addEventListener('error', onError, { once: true });
  });
}

function create2d(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('フレームを描画できませんでした');
  return { canvas, context };
}

/** 窓の残像を1枚作る: 真ん中のフレームの上に、各フレームの白いボールを時刻の色で塗り重ね、目盛りを描く */
function drawWindow(middle: ImageData, masks: Uint8Array[], scale: number): string {
  const width = SIMULATOR_WIDTH;
  const height = SIMULATOR_HEIGHT;
  const base = create2d(width, height);
  const image = new ImageData(new Uint8ClampedArray(middle.data), width, height);
  masks.forEach((mask, j) => {
    const [r, g, b] = trailColor(j, masks.length);
    for (let p = 0; p < width * height; p++) {
      if (!mask[p]) continue;
      image.data[p * 4] = r;
      image.data[p * 4 + 1] = g;
      image.data[p * 4 + 2] = b;
    }
  });
  base.context.putImageData(image, 0, 0);

  const out = create2d(width * WINDOW_UPSCALE, height * WINDOW_UPSCALE);
  out.context.drawImage(base.canvas, 0, 0, out.canvas.width, out.canvas.height);
  out.context.strokeStyle = RULER_COLOR;
  out.context.fillStyle = RULER_COLOR;
  out.context.lineWidth = DASH_WIDTH;
  out.context.font = LABEL_FONT;
  out.context.textBaseline = 'top';
  for (const line of rulerLines(scale)) {
    const y = line.y * WINDOW_UPSCALE;
    out.context.beginPath();
    for (let x = DASH_START_X; x < out.canvas.width; x += DASH_STEP) {
      out.context.moveTo(x, y);
      out.context.lineTo(x + DASH_LENGTH, y);
    }
    out.context.stroke();
    out.context.fillText(line.label, LABEL_X, y - LABEL_OFFSET_Y);
  }
  return out.canvas.toDataURL('image/jpeg', WINDOW_JPEG_QUALITY);
}

/**
 * シミュレーターで「動画を保存」した動画を解析する
 * - ボール数・縮尺はコードで求める (Jev は数え上げが苦手)
 * - 窓ごとの残像を作り、Jev に聞く画像にする
 */
export const useSiteswapAnalyzer = () => {
  const analyze = useCallback(async (file: File): Promise<SiteswapAnalysis> => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    video.src = url;

    try {
      await waitFor(video, 'loadedmetadata');
      const aspect = video.videoWidth / video.videoHeight;
      const expected = SIMULATOR_WIDTH / SIMULATOR_HEIGHT;
      if (Math.abs(aspect - expected) / expected > ASPECT_TOLERANCE) {
        throw new Error('サイトスワップの判定は、サイトスワップマスターのシミュレーターで保存した動画（縦長 300×500）にだけ対応しています');
      }
      if (!Number.isFinite(video.duration) || video.duration < MIN_DURATION_SECONDS) {
        throw new Error(`動画が短すぎます（${Math.ceil(MIN_DURATION_SECONDS)}秒以上必要です）`);
      }

      const { context } = create2d(SIMULATOR_WIDTH, SIMULATOR_HEIGHT);
      const times: number[] = [];
      for (let k = 0; (k + 0.5) / ANALYSIS_FPS < video.duration; k++) times.push((k + 0.5) / ANALYSIS_FPS);

      const centers = windowCenters();
      const windowFrames = centers.map((center) => framesInWindow(times, center));
      const middles = new Set(windowFrames.map((idx) => idx[Math.floor(idx.length / 2)]));

      const masks: Uint8Array[] = [];
      const middleImages = new Map<number, ImageData>();
      const topYs: number[] = [];
      let balls = 0;
      // シークは同時に走らせられないので順番に取る
      for (let i = 0; i < times.length; i++) {
        const seeked = waitFor(video, 'seeked');
        video.currentTime = times[i];
        await seeked;
        context.drawImage(video, 0, 0, SIMULATOR_WIDTH, SIMULATOR_HEIGHT);
        const pixels = context.getImageData(0, 0, SIMULATOR_WIDTH, SIMULATOR_HEIGHT);
        const mask = whiteMask(pixels.data, SIMULATOR_WIDTH, SIMULATOR_HEIGHT);
        masks.push(mask);
        if (middles.has(i)) middleImages.set(i, pixels);

        const upper = findBlobs(mask, SIMULATOR_WIDTH, SIMULATOR_HEIGHT, SCALE_SEARCH_BOTTOM);
        topYs.push(upper.length > 0 ? Math.min(...upper.map((b) => b.y)) : Infinity);
        if (i % BALL_COUNT_SAMPLE_STEP === 0) {
          balls = Math.max(balls, findBlobs(mask, SIMULATOR_WIDTH, SIMULATOR_HEIGHT).length);
        }
      }
      if (balls === 0) throw new Error('ボールが見つかりませんでした');

      const { scale, reachesTop } = estimateScale(topYs);
      const windows = windowFrames.map((idx) => {
        const middle = middleImages.get(idx[Math.floor(idx.length / 2)]);
        if (!middle) throw new Error('残像を作れませんでした');
        return drawWindow(
          middle,
          idx.map((i) => masks[i]),
          scale
        );
      });

      return { balls, scale, reachesTop, windows, centers };
    } finally {
      URL.revokeObjectURL(url);
    }
  }, []);

  return { analyze };
};
