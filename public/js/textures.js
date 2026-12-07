// =============================================================
// 程序化纹理：行星表面、恒星表面、光晕、星云、行星环
// 全部使用 Canvas 生成，无外部图片依赖，外观可复现
// =============================================================
import * as THREE from '../vendor/three.module.js';
import { mulberry32, hashString, clamp } from './utils.js';

// ---------- 颜色工具 ----------
function hexToRgb(hex) {
  const h = String(hex || '#888888').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [140, 140, 140];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function css(rgb, alpha = 1) {
  return `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${alpha})`;
}

function mixRgb(a, b, t) {
  const k = clamp(t, 0, 1);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

function shade(rgb, factor) {
  return [clamp(rgb[0] * factor, 0, 255), clamp(rgb[1] * factor, 0, 255), clamp(rgb[2] * factor, 0, 255)];
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// 柔和的椭圆光斑，并在 x 方向复制以消除球面贴图的经度接缝
function softBlob(ctx, w, x, y, rx, ry, rgb, alpha, rotation = 0) {
  if (rx <= 0 || ry <= 0) return;
  for (const dx of [-w, 0, w]) {
    ctx.save();
    ctx.translate(x + dx, y);
    ctx.rotate(rotation);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, css(rgb, alpha));
    g.addColorStop(0.45, css(rgb, alpha * 0.6));
    g.addColorStop(1, css(rgb, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// 横向波纹线（云带 / 风蚀条纹），跨经度复制
function wavyLine(ctx, w, x, y, length, amplitude, rgb, alpha, lineWidth) {
  for (const dx of [-w, 0, w]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y);
    const steps = 8;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      ctx.lineTo(
        x + dx + length * t,
        y + Math.sin(t * Math.PI * 2 + y * 0.05) * amplitude * Math.sin(t * Math.PI)
      );
    }
    ctx.strokeStyle = css(rgb, alpha);
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

// 通用撞击坑
function drawCraters(ctx, w, h, rand, baseRgb, count) {
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = h * (0.06 + rand() * 0.88);
    const r = 1 + Math.pow(rand(), 2.2) * 11;
    const dark = shade(baseRgb, 0.55);
    const light = shade(baseRgb, 1.45);
    softBlob(ctx, w, x, y, r * 1.05, r * 0.95, dark, 0.32);
    // 坑缘高光
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.06, r * 0.94, 0, Math.PI * 0.15, Math.PI * 1.1);
    ctx.strokeStyle = css(light, 0.16);
    ctx.lineWidth = Math.max(0.7, r * 0.1);
    ctx.stroke();
    ctx.restore();
  }
}

// 极冠
function drawCaps(ctx, w, h, rgb, alpha, height) {
  const top = ctx.createLinearGradient(0, 0, 0, h * height);
  top.addColorStop(0, css(rgb, alpha));
  top.addColorStop(0.65, css(rgb, alpha * 0.35));
  top.addColorStop(1, css(rgb, 0));
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, w, h * height);

  const bottom = ctx.createLinearGradient(0, h, 0, h * (1 - height));
  bottom.addColorStop(0, css(rgb, alpha));
  bottom.addColorStop(0.65, css(rgb, alpha * 0.35));
  bottom.addColorStop(1, css(rgb, 0));
  ctx.fillStyle = bottom;
  ctx.fillRect(0, h * (1 - height), w, h * height);
}

// 极区压暗，增强球体感
function addPoleShade(ctx, w, h, strength) {
  const top = ctx.createLinearGradient(0, 0, 0, h * 0.2);
  top.addColorStop(0, `rgba(2, 4, 6, ${strength})`);
  top.addColorStop(1, 'rgba(2, 4, 6, 0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, w, h * 0.2);

  const bottom = ctx.createLinearGradient(0, h, 0, h * 0.8);
  bottom.addColorStop(0, `rgba(2, 4, 6, ${strength})`);
  bottom.addColorStop(1, 'rgba(2, 4, 6, 0)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, h * 0.8, w, h * 0.2);
}

// 细密噪点
function addSpeckle(ctx, w, h, rand, rgb, count, alpha) {
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const c = rand() > 0.5 ? shade(rgb, 1.18) : shade(rgb, 0.85);
    ctx.fillStyle = css(c, alpha * (0.4 + rand() * 0.6));
    ctx.fillRect(x, y, 1 + rand() * 1.4, 1 + rand() * 1.2);
  }
}

// ---------- 气态巨行星 ----------
function drawGas(ctx, w, h, rand, A, B) {
  const bands = 8 + Math.floor(rand() * 10);
  const phase = rand() * Math.PI * 2;
  for (let y = 0; y < h; y++) {
    const v = y / h;
    const wave = Math.sin(v * Math.PI * bands + Math.sin(v * 9 + phase) * 1.15);
    let n = 0.5 + 0.5 * wave;
    n = Math.pow(n, 1.35);
    const c = mixRgb(B, A, 0.24 + n * 0.66);
    ctx.fillStyle = css(c);
    ctx.fillRect(0, y, w, 1);
  }

  // 细长云带
  for (let i = 0; i < 40; i++) {
    const y = h * (0.06 + rand() * 0.88);
    const x = rand() * w;
    const len = w * (0.12 + rand() * 0.6);
    const amp = 1 + rand() * 7;
    const c = mixRgb(A, B, rand());
    wavyLine(ctx, w, x, y, len, amp, c, 0.05 + rand() * 0.12, 0.8 + rand() * 3.4);
  }

  // 涡旋风暴
  const storms = 5 + Math.floor(rand() * 7);
  for (let i = 0; i < storms; i++) {
    const x = rand() * w;
    const y = h * (0.18 + rand() * 0.64);
    const rx = 14 + rand() * 70;
    const ry = 4 + rand() * 13;
    const c = rand() > 0.4 ? shade(A, 1.1) : shade(B, 0.9);
    softBlob(ctx, w, x, y, rx, ry, c, 0.08 + rand() * 0.12, (rand() - 0.5) * 0.2);
  }

  // 标志性大风暴
  if (rand() > 0.42) {
    const x = w * (0.25 + rand() * 0.5);
    const y = h * (0.48 + rand() * 0.22);
    const rx = 38 + rand() * 34;
    const ry = rx * (0.32 + rand() * 0.12);
    softBlob(ctx, w, x, y, rx, ry, shade(A, 1.16), 0.22);
    softBlob(ctx, w, x + rx * 0.2, y, rx * 0.55, ry * 0.6, shade(B, 1.15), 0.18);
  }

  drawCaps(ctx, w, h, shade(B, 1.15), 0.1, 0.05);
  addPoleShade(ctx, w, h, 0.3);
}

// ---------- 岩质行星 ----------
function drawRocky(ctx, w, h, rand, A, B) {
  ctx.fillStyle = css(mixRgb(A, B, 0.32));
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 110; i++) {
    const c = mixRgb(A, B, rand());
    softBlob(
      ctx,
      w,
      rand() * w,
      h * (0.05 + rand() * 0.9),
      6 + rand() * 52,
      4 + rand() * 26,
      c,
      0.1 + rand() * 0.24,
      (rand() - 0.5) * 0.5
    );
  }

  drawCraters(ctx, w, h, rand, mixRgb(A, B, 0.5), 65);

  // 断裂岩脊
  for (let i = 0; i < 18; i++) {
    const x = rand() * w;
    const y = h * (0.1 + rand() * 0.8);
    wavyLine(ctx, w, x, y, 40 + rand() * 160, 1 + rand() * 5, shade(B, 1.2), 0.06 + rand() * 0.08, 0.8 + rand() * 1.6);
  }

  drawCaps(ctx, w, h, [232, 236, 240], 0.08 + rand() * 0.08, 0.05 + rand() * 0.03);
  addPoleShade(ctx, w, h, 0.24);
}

// ---------- 沙漠行星 ----------
function drawDesert(ctx, w, h, rand, A, B) {
  const base = mixRgb(A, [160, 100, 58], 0.25);
  ctx.fillStyle = css(base);
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 80; i++) {
    const c = mixRgb(base, rand() > 0.5 ? B : shade(A, 0.7), rand() * 0.8);
    softBlob(ctx, w, rand() * w, h * (0.08 + rand() * 0.84), 10 + rand() * 60, 5 + rand() * 24, c, 0.08 + rand() * 0.16);
  }

  // 风蚀条纹
  for (let i = 0; i < 110; i++) {
    const c = rand() > 0.5 ? shade(B, 1.12) : shade(A, 0.72);
    const y = h * (0.05 + rand() * 0.9);
    wavyLine(ctx, w, rand() * w, y, w * (0.1 + rand() * 0.5), 1 + rand() * 8, c, 0.04 + rand() * 0.1, 0.7 + rand() * 2.4);
  }

  // 沙丘弧线
  for (let i = 0; i < 26; i++) {
    const x = rand() * w;
    const y = h * (0.2 + rand() * 0.6);
    const r = 12 + rand() * 40;
    for (const dx of [-w, 0, w]) {
      ctx.beginPath();
      ctx.ellipse(x + dx, y, r, r * 0.28, -0.25 + rand() * 0.2, Math.PI * 0.15, Math.PI * 0.9);
      ctx.strokeStyle = css(shade(B, 1.1), 0.12);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  drawCaps(ctx, w, h, [235, 236, 230], 0.14, 0.06);
  addPoleShade(ctx, w, h, 0.26);
}

// ---------- 海洋行星 ----------
function drawOcean(ctx, w, h, rand, A, B) {
  const deep = shade(A, 0.62);
  const mid = mixRgb(A, [24, 66, 96], 0.35);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, css(deep));
  grad.addColorStop(0.5, css(mid));
  grad.addColorStop(1, css(shade(A, 0.78)));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 浅海
  for (let i = 0; i < 26; i++) {
    softBlob(ctx, w, rand() * w, h * (0.16 + rand() * 0.68), 24 + rand() * 90, 10 + rand() * 36, shade(A, 1.35), 0.06 + rand() * 0.1);
  }

  // 云系：集中于中低纬度
  for (let i = 0; i < 34; i++) {
    const cx = rand() * w;
    const cy = h * (0.16 + rand() * 0.66);
    const cluster = 5 + Math.floor(rand() * 10);
    for (let s = 0; s < cluster; s++) {
      softBlob(
        ctx,
        w,
        cx + (rand() - 0.5) * 110,
        cy + (rand() - 0.5) * 26,
        8 + rand() * 34,
        4 + rand() * 14,
        B,
        0.05 + rand() * 0.12,
        (rand() - 0.5) * 0.3
      );
    }
  }

  // 高层云带
  for (let i = 0; i < 26; i++) {
    wavyLine(
      ctx,
      w,
      rand() * w,
      h * (0.14 + rand() * 0.72),
      w * (0.15 + rand() * 0.5),
      1 + rand() * 6,
      B,
      0.05 + rand() * 0.1,
      1 + rand() * 5
    );
  }

  drawCaps(ctx, w, h, [230, 242, 250], 0.34, 0.055);
  addPoleShade(ctx, w, h, 0.3);
}

// ---------- 冰质行星 ----------
function drawIce(ctx, w, h, rand, A, B) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, css(shade(B, 0.94)));
  grad.addColorStop(0.5, css(mixRgb(A, B, 0.55)));
  grad.addColorStop(1, css(shade(A, 0.9)));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 70; i++) {
    const c = mixRgb(A, B, rand());
    softBlob(ctx, w, rand() * w, h * (0.06 + rand() * 0.88), 16 + rand() * 70, 5 + rand() * 24, c, 0.08 + rand() * 0.18);
  }

  // 经向冰裂
  for (let i = 0; i < 34; i++) {
    const x = rand() * w;
    const y = h * (0.08 + rand() * 0.8);
    const len = 20 + rand() * 90;
    ctx.beginPath();
    let px = x;
    let py = y;
    ctx.moveTo(px, py);
    const segs = 5 + Math.floor(rand() * 5);
    for (let s = 0; s < segs; s++) {
      px += (rand() - 0.5) * 14;
      py += len / segs;
      ctx.lineTo(px, py);
    }
    ctx.strokeStyle = css(shade(A, 0.72), 0.16 + rand() * 0.14);
    ctx.lineWidth = 0.8 + rand() * 1.4;
    ctx.stroke();
  }

  drawCaps(ctx, w, h, [240, 248, 252], 0.3, 0.07);
  addPoleShade(ctx, w, h, 0.18);
}

// ---------- 熔岩行星 ----------
function drawLava(ctx, w, h, rand, A, B) {
  // 主贴图
  ctx.fillStyle = css(shade(B, 0.75));
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 90; i++) {
    const dark = mixRgb(shade(B, 0.7), [40, 18, 12], rand());
    softBlob(ctx, w, rand() * w, h * (0.04 + rand() * 0.92), 8 + rand() * 48, 5 + rand() * 30, dark, 0.18 + rand() * 0.25);
  }

  // 发光裂缝：同一路径绘制到自发光贴图
  const emissive = makeCanvas(w, h);
  const ectx = emissive.getContext('2d');
  ectx.fillStyle = '#000';
  ectx.fillRect(0, 0, w, h);

  const cracks = [];
  for (let i = 0; i < 46; i++) {
    let x = rand() * w;
    let y = rand() * h;
    const points = [[x, y]];
    const segs = 6 + Math.floor(rand() * 12);
    for (let s = 0; s < segs; s++) {
      x += (rand() - 0.5) * 26;
      y += (rand() - 0.5) * 10 + 3;
      points.push([x, y]);
    }
    cracks.push(points);
  }

  for (const points of cracks) {
    for (const offset of [-w, 0, w]) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(points[0][0] + offset, points[0][1]);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0] + offset, points[i][1]);
      ctx.strokeStyle = css(A, 0.72);
      ctx.lineWidth = 0.8 + rand() * 1.5;
      ctx.shadowColor = css(A, 0.9);
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 自发光贴图使用同一组裂缝
  for (const points of cracks) {
    for (const offset of [-w, 0, w]) {
      ectx.beginPath();
      ectx.moveTo(points[0][0] + offset, points[0][1]);
      for (let i = 1; i < points.length; i++) ectx.lineTo(points[i][0] + offset, points[i][1]);
      ectx.strokeStyle = css(mixRgb(A, [255, 190, 120], 0.5), 0.85);
      ectx.lineWidth = 0.9 + rand() * 1.6;
      ectx.shadowColor = css(A, 1);
      ectx.shadowBlur = 10;
      ectx.stroke();
    }
  }

  // 熔池
  for (let i = 0; i < 14; i++) {
    const x = rand() * w;
    const y = h * (0.1 + rand() * 0.8);
    const r = 6 + rand() * 22;
    softBlob(ctx, w, x, y, r, r * 0.55, mixRgb(A, [255, 180, 90], 0.4), 0.32);
    softBlob(ectx, w, x, y, r * 0.75, r * 0.42, mixRgb(A, [255, 190, 100], 0.6), 0.5);
  }

  addPoleShade(ctx, w, h, 0.3);
  return emissive;
}

// ---------- 对外：行星全套纹理 ----------
export function createPlanetTextures(planet) {
  const w = 768;
  const h = 384;
  const rand = mulberry32(hashString(`${planet.id}-${planet.name}-${planet.kind}`));
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const A = hexToRgb(planet.colorA);
  const B = hexToRgb(planet.colorB);

  let emissiveCanvas = null;
  switch (planet.kind) {
    case 'gas':
      drawGas(ctx, w, h, rand, A, B);
      break;
    case 'ocean':
      drawOcean(ctx, w, h, rand, A, B);
      break;
    case 'ice':
      drawIce(ctx, w, h, rand, A, B);
      break;
    case 'desert':
      drawDesert(ctx, w, h, rand, A, B);
      break;
    case 'lava':
      emissiveCanvas = drawLava(ctx, w, h, rand, A, B);
      addSpeckle(ctx, w, h, rand, A, 800, 0.05);
      break;
    case 'rocky':
    default:
      drawRocky(ctx, w, h, rand, A, B);
      break;
  }

  if (planet.kind !== 'gas' && planet.kind !== 'lava') {
    addSpeckle(ctx, w, h, rand, mixRgb(A, B, 0.5), 1500, 0.045);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 8;

  let emissiveMap = null;
  if (emissiveCanvas) {
    emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.wrapS = THREE.RepeatWrapping;
    emissiveMap.anisotropy = 8;
  }

  const roughness = planet.kind === 'ocean' ? 0.48 : planet.kind === 'ice' ? 0.5 : planet.kind === 'gas' ? 0.9 : 0.92;
  return { map, emissiveMap, roughness };
}

// ---------- 行星环 ----------
export function createRingTexture(colorA, colorB, seed) {
  const w = 1024;
  const h = 64;
  const rand = mulberry32(hashString(`ring-${seed}`));
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const A = hexToRgb(colorA);
  const B = hexToRgb(colorB);

  // 环形纹理的 U 方向对应半径，条纹沿 U 分布
  for (let x = 0; x < w; x++) {
    const t = x / w;
    const band =
      0.5 +
      0.28 * Math.sin(t * 92 + rand() * 0.02) +
      0.16 * Math.sin(t * 233 + 1.7) +
      0.1 * Math.sin(t * 517 + 0.4);
    let alpha = clamp(0.18 + band * 0.55, 0, 0.85);
    // 卡西尼缝一类的环隙
    if (t > 0.56 && t < 0.6) alpha *= 0.12;
    if (t > 0.78 && t < 0.795) alpha *= 0.25;
    if (t < 0.03 || t > 0.97) alpha *= 0.2;
    const c = mixRgb(A, B, rand() * 0.8);
    ctx.fillStyle = css(c, alpha);
    ctx.fillRect(x, 0, 1.2, h);
  }

  // 上下轻微透明，让环看起来更薄
  const fade = ctx.createLinearGradient(0, 0, 0, h);
  fade.addColorStop(0, 'rgba(0,0,0,0.45)');
  fade.addColorStop(0.25, 'rgba(0,0,0,0)');
  fade.addColorStop(0.75, 'rgba(0,0,0,0)');
  fade.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  return tex;
}

// ---------- 恒星表面 ----------
export function createStarTexture(colorHex, seed) {
  const w = 512;
  const h = 256;
  const rand = mulberry32(hashString(`star-${seed}`));
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const base = hexToRgb(colorHex);

  ctx.fillStyle = css(base);
  ctx.fillRect(0, 0, w, h);

  // 米粒组织
  for (let i = 0; i < 900; i++) {
    const bright = rand() > 0.45;
    const c = bright ? mixRgb(base, [255, 250, 238], 0.45 + rand() * 0.4) : shade(base, 0.8);
    softBlob(ctx, w, rand() * w, rand() * h, 2 + rand() * 9, 2 + rand() * 6, c, 0.045 + rand() * 0.08);
  }

  // 少量暗斑
  for (let i = 0; i < 7; i++) {
    softBlob(ctx, w, rand() * w, h * (0.2 + rand() * 0.6), 4 + rand() * 14, 3 + rand() * 8, shade(base, 0.45), 0.2);
  }

  // 赤道略亮
  const glow = ctx.createLinearGradient(0, 0, 0, h);
  glow.addColorStop(0, 'rgba(0,0,0,0.18)');
  glow.addColorStop(0.5, 'rgba(255,255,255,0.05)');
  glow.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

// ---------- 光晕（叠加发光） ----------
let glowTexture = null;
export function getGlowTexture() {
  if (glowTexture) return glowTexture;
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.12, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.32, 'rgba(255,255,255,0.26)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.06)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  glowTexture = new THREE.CanvasTexture(canvas);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  return glowTexture;
}

// ---------- 星云背景 ----------
export function createNebulaTexture(colorHex, seed) {
  const size = 512;
  const rand = mulberry32(hashString(`nebula-${seed}`));
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const rgb = hexToRgb(colorHex);

  for (let i = 0; i < 5; i++) {
    const x = size * (0.3 + rand() * 0.4);
    const y = size * (0.3 + rand() * 0.4);
    const r = size * (0.14 + rand() * 0.2);
    softBlob(ctx, size, x, y, r, r * (0.5 + rand() * 0.6), rgb, 0.05 + rand() * 0.05, rand() * Math.PI);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
