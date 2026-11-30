// -----------------------------------
// サイトスワップ判定の定数
// 対象: サイトスワップマスターのシミュレーター (https://umejugg.com/siteswapmaster/simulation) で
//       「動画を保存」した動画 (標準速度・300×500)
// 検討の経緯: docs/research/2026-11-30-jev-siteswap.md
// -----------------------------------

/** 照合の精度はこのバージョンで測った。変えるときは scripts/siteswap-jev で測り直す */
export const SITESWAP_JEV_MODEL = 'jev-1.14.0';

/** シミュレーターの画面サイズ (動画もこの大きさで書き出される) */
export const SIMULATOR_WIDTH = 300;
export const SIMULATOR_HEIGHT = 500;
/** 縦横比のずれをこの割合まで許す */
export const ASPECT_TOLERANCE = 0.05;

/** 動画から書き出すフレームの間隔 */
export const ANALYSIS_FPS = 30;
/** 標準速度のシミュレーターは 1秒に3拍で、パターンによらない */
export const BEATS_PER_SECOND = 3;

/** ボールの白 (背景は灰色、人は黒) */
export const WHITE_THRESHOLD = 200;
/** これより小さい白い塊は、ボールではなくノイズとみなす (ピクセル数) */
export const MIN_BLOB_SIZE = 20;
/** ボール数は、このフレームおきに数えた最大値にする */
export const BALL_COUNT_SAMPLE_STEP = 7;

// 頂点の高さの式: y = HAND_Y − RISE·n²/M² (M は一番高い投げ、最小5)
export const HAND_Y = 395;
export const RISE = 355;
export const MIN_SCALE_THROW = 5;
export const MAX_THROW = 9;
export const MAX_PERIOD = 5;

/** 縮尺を求めるときに見る範囲 (手元より上) */
export const SCALE_SEARCH_BOTTOM = 330;
/** 頂点がこれより上なら「上端まで上がった」 */
export const TOP_APEX_Y = 55;
/** 頂点の前後このフレーム数の高さから曲がり具合を出す */
export const CURVATURE_SPAN = 6;
/** 30fps・標準速度で実測した、M ごとの曲がり具合 (ピクセル/フレーム²) の代表値 */
export const CURVATURE_BY_SCALE: Record<number, number> = { 5: 0.84, 6: 0.55, 7: 0.39, 8: 0.265, 9: 0.205 };

/** 窓: 0.25拍おきに、中心から ±0.3拍のフレームを重ねる */
export const WINDOW_HALF_BEATS = 0.3;
export const WINDOW_STEP_BEATS = 0.25;
export const WINDOW_START_SECONDS = 1.0;
export const WINDOW_COUNT = 33;
/** これより短い動画は窓が足りない */
export const MIN_DURATION_SECONDS = WINDOW_START_SECONDS + (WINDOW_COUNT * WINDOW_STEP_BEATS) / BEATS_PER_SECOND + 0.2;
/** Jev に送る残像は2倍に拡大して目盛りを描く */
export const WINDOW_UPSCALE = 2;
export const WINDOW_JPEG_QUALITY = 0.85;

/** 目盛りのラベル。数字は見せず、A=3, B=4, ... の対応はコードだけが持つ */
export const RULER_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;

/** 1リクエストに入れる窓の数 (600×1000 の画像は15枚で通り、20枚で max_tokens_exceeded) */
export const WINDOWS_PER_REQUEST = 8;

// 照合
/** 頂点からこの拍以内の窓は「頂点が写るはず」 */
export const NEAR_BEATS = 0.2;
/** 頂点からこの拍より離れた窓は「頂点が写らないはず」。間の窓は使わない */
export const FAR_BEATS = 0.6;
export const LIKELIHOOD_EPS = 0.02;
export const PHASE_STEP = 0.05;
/** 拍の速さのずれをこの範囲で探す */
export const RATE_FACTORS = [0.98, 0.99, 1, 1.01, 1.02];
/** 1位と2位の点差がこれ未満なら「僅差」として、人の確認を促す */
export const LOW_MARGIN = 2;
/** 画面に出す候補の数 */
export const RANKING_SIZE = 5;

/** Jev に渡す残像の説明 (この後ろに「左端にラベル（A〜C）があります。」を付ける。文面は scripts/siteswap-jev で測ったものと同じ) */
export const WINDOWS_ABOUT =
  '`windows` の各画像は、棒人間がボールジャグリングをしている動画の、ごく短い時間を1枚に重ねた残像です。' +
  '丸はボールの位置で、色は時刻を表します（青が古く、赤が新しい）。' +
  '速く動くボールは縦や斜めの筋になり、頂点で止まりかけたボールは色の違う丸が1か所に固まります。' +
  '水平の破線は高さの目盛りで、';

/** 道具の判定 (Choice)。説明の長さと粒度は揃える (長い説明の選択肢に寄るため) */
export const PROP_CRITERIA = {
  ディアボロ: '2本のスティックの間に張った紐の上で、お椀を2つつないだ形の独楽を回している',
  ボール: '丸いボールを手で投げ上げて受け止めることを、左右の手で繰り返している',
} as const;

export type PropName = keyof typeof PROP_CRITERIA;
export const BALL_PROP: PropName = 'ボール';
