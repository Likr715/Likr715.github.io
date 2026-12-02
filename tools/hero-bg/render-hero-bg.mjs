/**
 * 作品集 Hero 背景动画生成器 · 「落在纸上的光」
 * ---------------------------------------------------------------
 * 纯代码生成（无素材、无第三方依赖），输出 5 秒无缝循环视频。
 *
 *   node tools/hero-bg/render-hero-bg.mjs
 *
 * 设计约束：
 *  1. 时长严格 5s，所有运动都是 sin/cos(2πt/5) 的组合 → 首尾帧数学上完全相接；
 *  2. 以 30fps 输出，150 帧，不重复末帧（避免循环处停顿一帧）；
 *  3. 画面 90% 是低频柔和渐变，编码后体积极小；
 *  4. 构图重心压在画面中间偏右，移动端 object-fit: cover 裁切后仍然成立。
 *
 * 依赖：ffmpeg（可用 FFMPEG 环境变量指定路径）。
 */

import { spawn } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');

/* ---------------- 可调参数 ---------------- */
const W = 1440;
const H = 810;
const FPS = 30;
const SECONDS = 5;
const FRAMES = FPS * SECONDS;
const TAU = Math.PI * 2;

const OUT_DIR = resolve(ROOT, 'public/portfolio/assets/video');
const MP4 = resolve(OUT_DIR, 'hero-light.mp4');
const WEBM = resolve(OUT_DIR, 'hero-light.webm');
const POSTER = resolve(OUT_DIR, 'hero-light-poster.jpg');

/* 页面设计令牌（与 portfolio.css 的 :root 对齐） */
const PAPER = [242, 245, 244];   // --bg     #F2F5F4
const WARM = [255, 233, 218];    // 由 --accent 提亮：暖光落在纸上，而不是印一块砖红
const COOL = [188, 205, 201];    // 冷调阴影，压住左下角
const RAY = [255, 250, 241];     // 光带高光
const INK = [23, 33, 38];        // --ink    #172126

/* 光场：极宽、极低频的色域叠在纸底上。半径远大于画面，靠「场」而不是「光斑」成形 */
const WARM_CFG = { cx: 0.760, cy: 0.200, rx: 0.86, ry: 0.78, alpha: 0.560, soft: 1.05 };
const COOL_CFG = { cx: 0.060, cy: 0.960, rx: 0.80, ry: 0.74, alpha: 0.250, soft: 1.15 };
const SHADE_CFG = { cx: 0.020, cy: 1.040, rx: 0.62, ry: 0.58, alpha: 0.050, soft: 1.45 };
/* 光源本体：藏在右上角画面外，只留一圈很淡的晕 */
const SUN_CFG = { cx: 1.045, cy: -0.030, rx: 0.36, ry: 0.32, alpha: 0.520, soft: 1.30 };
/* 光带：两条极宽的斜向高光，缓慢呼吸，模拟窗光在纸上的落点 */
const RAY_CFG = { angle: -0.42, sigma: 0.130, gap: 0.28, alpha: 0.220 };
const GRAIN = 1.9;               // 静态纸纹，压住 8bit 渐变的色阶断层

/* ---------------- 预计算 ---------------- */
const N = W * H;

const u = new Float32Array(N);
const v = new Float32Array(N);
for (let y = 0, i = 0; y < H; y++) {
  const ny = y / (H - 1);
  for (let x = 0; x < W; x++, i++) {
    u[i] = x / (W - 1);
    v[i] = ny;
  }
}

/** 椭圆归一化距离平方 */
function ellipseD2(cfg) {
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const dx = (u[i] - cfg.cx) / cfg.rx;
    const dy = (v[i] - cfg.cy) / cfg.ry;
    out[i] = dx * dx + dy * dy;
  }
  return out;
}

const COOL_D2 = ellipseD2(COOL_CFG);
const SHADE_D2 = ellipseD2(SHADE_CFG);
const SUN_D2 = ellipseD2(SUN_CFG);

/* 暖光中心做 ±2.4% 的缓慢漂移：预计算两个错位的光场，逐帧线性插值，
   比每帧重算一遍距离场便宜，也比单纯呼吸更容易被眼睛察觉「光在动」。 */
const WARM_D2_A = ellipseD2({ ...WARM_CFG, cx: WARM_CFG.cx + 0.024, cy: WARM_CFG.cy - 0.010 });
const WARM_D2_B = ellipseD2({ ...WARM_CFG, cx: WARM_CFG.cx - 0.024, cy: WARM_CFG.cy + 0.010 });

/**
 * 上下边缘衰减：视频横向铺满视口，左右两边就是浏览器窗口边缘，不存在接缝；
 * 只有上下两条边贴着页眉细线和下一块 section，用 8~14% 的竖直渐变把它压回纸本色，
 * 这样贴进页面时看不到一条「视频矩形」的边界。衰减只沿 v 轴，不会把光场切成光斑。
 */
const EDGE = new Float32Array(N);
function smoothstep(e0, e1, x) {
  let t = (x - e0) / (e1 - e0);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return t * t * (3 - 2 * t);
}
for (let i = 0; i < N; i++) {
  EDGE[i] = smoothstep(0, 0.085, v[i]) * smoothstep(1, 0.86, v[i]);
}

// 光带：沿法线方向的坐标
const rayS = new Float32Array(N);
const ca = Math.cos(RAY_CFG.angle);
const sa = Math.sin(RAY_CFG.angle);
for (let i = 0; i < N; i++) {
  const x = u[i] - 0.5;
  const y = (v[i] - 0.5) * (W / H);
  rayS[i] = x * ca + y * sa;
}

// 静态纸纹：一次生成、逐帧不变（压缩器只需在首帧描述一次）
let seed = 0x9e3779b9;
function rand() {
  seed ^= seed << 13; seed >>>= 0;
  seed ^= seed >> 17;
  seed ^= seed << 5; seed >>>= 0;
  return seed / 0xffffffff;
}
const grain = new Float32Array(N);
for (let i = 0; i < N; i++) grain[i] = (rand() * 2 - 1) * GRAIN;

/* ---------------- 单帧渲染 ---------------- */
const frame = Buffer.allocUnsafe(N * 3);

/** 1/(1+x) 衰减：比高斯平缓得多，画面上不会出现「圆形光斑」的闭合轮廓 */
function falloff(d2, soft) {
  return 1 / (1 + d2 * soft);
}

function renderFrame(t) {
  const p = t * TAU;

  // 暖光：亮度、半径、位置各呼吸一次 / 5s
  const warmA = WARM_CFG.alpha * (0.74 + 0.26 * (0.5 + 0.5 * Math.sin(p - 0.55)));
  const warmR = 1 + 0.065 * Math.sin(p - 0.15);
  const warmK = 1 / (warmR * warmR);
  const warmDrift = 0.5 + 0.5 * Math.sin(p - 0.30);

  // 冷光：反相呼吸，形成互补
  const coolA = COOL_CFG.alpha * (0.70 + 0.30 * (0.5 + 0.5 * Math.sin(p + 2.35)));
  const coolR = 1 + 0.075 * Math.sin(p + 1.9);
  const coolK = 1 / (coolR * coolR);

  const shadeA = SHADE_CFG.alpha * (0.85 + 0.15 * (0.5 + 0.5 * Math.sin(p + 3.4)));
  const sunA = SUN_CFG.alpha * (0.75 + 0.25 * (0.5 + 0.5 * Math.sin(p - 0.2)));

  // 光带：整体横移，位移本身是正弦 → 循环处无跳变
  const drift = 0.042 * Math.sin(p + 0.4);
  const b1 = drift - RAY_CFG.gap;
  const b2 = drift + RAY_CFG.gap;
  const rayA = RAY_CFG.alpha * (0.60 + 0.40 * (0.5 + 0.5 * Math.sin(p * 2 - 1.1)));
  const inv2s2 = 1 / (2 * RAY_CFG.sigma * RAY_CFG.sigma);

  for (let i = 0, o = 0; i < N; i++, o += 3) {
    const edge = EDGE[i];
    const d2w = WARM_D2_A[i] + (WARM_D2_B[i] - WARM_D2_A[i]) * warmDrift;
    const aw = falloff(d2w * warmK, WARM_CFG.soft) * warmA * edge;
    const ac = falloff(COOL_D2[i] * coolK, COOL_CFG.soft) * coolA * edge;
    const as = falloff(SHADE_D2[i], SHADE_CFG.soft) * shadeA * edge;
    const asu = falloff(SUN_D2[i], SUN_CFG.soft) * sunA * edge;

    let r = PAPER[0], g = PAPER[1], b = PAPER[2];
    r += (COOL[0] - r) * ac; g += (COOL[1] - g) * ac; b += (COOL[2] - b) * ac;
    r += (WARM[0] - r) * aw; g += (WARM[1] - g) * aw; b += (WARM[2] - b) * aw;
    r += (RAY[0] - r) * asu; g += (RAY[1] - g) * asu; b += (RAY[2] - b) * asu;
    r += (INK[0] - r) * as;  g += (INK[1] - g) * as;  b += (INK[2] - b) * as;

    const s = rayS[i];
    let d = s - b1;
    d *= d * inv2s2;
    let al = d > 12 ? 0 : Math.exp(-d);
    d = s - b2;
    d *= d * inv2s2;
    al += d > 12 ? 0 : Math.exp(-d);
    al *= rayA * edge;
    r += (RAY[0] - r) * al; g += (RAY[1] - g) * al; b += (RAY[2] - b) * al;

    const n = grain[i];
    r += n; g += n; b += n;

    frame[o] = r < 0 ? 0 : r > 255 ? 255 : r + 0.5;
    frame[o + 1] = g < 0 ? 0 : g > 255 ? 255 : g + 0.5;
    frame[o + 2] = b < 0 ? 0 : b > 255 ? 255 : b + 0.5;
  }
  return frame;
}

/* ---------------- 编码 ---------------- */
function run(cmd, args) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'inherit', 'inherit'] });
    p.on('error', rej);
    p.on('close', (code) => (code === 0 ? res() : rej(new Error(`${cmd} exited ${code}`))));
  });
}

async function main() {
  const ffmpeg = process.env.FFMPEG || 'ffmpeg';
  await mkdir(OUT_DIR, { recursive: true });
  await rm(MP4, { force: true });
  await rm(WEBM, { force: true });

  const enc = spawn(ffmpeg, [
    '-y', '-hide_banner', '-loglevel', 'warning',
    '-f', 'rawvideo', '-pix_fmt', 'rgb24',
    '-s', `${W}x${H}`, '-r', String(FPS),
    '-i', 'pipe:0',
    '-map', '0:v', '-an',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
    '-profile:v', 'high', '-level', '4.0',
    '-x264-params', 'keyint=150:min-keyint=150:scenecut=0:ipratio=1.0:pbratio=1.0',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=lanczos,format=yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-movflags', '+faststart',
    MP4,
    '-map', '0:v', '-an',
    '-c:v', 'libvpx-vp9', '-crf', '24', '-b:v', '0',
    '-deadline', 'good', '-cpu-used', '2', '-row-mt', '1',
    '-pix_fmt', 'yuv420p', '-g', String(FRAMES),
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=lanczos,format=yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    WEBM,
  ]);

  let settled = false;
  const done = new Promise((res, rej) => {
    enc.on('close', (code) => { settled = true; code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}`)); });
    enc.on('error', (e) => { if (!settled) rej(e); });
  });

  const t0 = Date.now();
  for (let f = 0; f < FRAMES; f++) {
    const buf = renderFrame(f / FRAMES);
    if (!enc.stdin.write(Buffer.from(buf))) {
      await new Promise((r) => enc.stdin.once('drain', r));
    }
    if (f % 30 === 0) process.stdout.write(`  frame ${f}/${FRAMES}\r`);
  }
  enc.stdin.end();
  await done;
  console.log(`\n  ${FRAMES} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

  // 封面：取首帧，与视频第一帧完全一致
  await run(ffmpeg, [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-ss', '0', '-i', MP4, '-frames:v', '1',
    '-q:v', '4', POSTER,
  ]);

  console.log(`  ${MP4}\n  ${WEBM}\n  ${POSTER}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
