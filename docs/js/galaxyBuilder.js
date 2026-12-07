// =============================================================
// 星系程序化建模
// 依据每个星系的形态参数（旋臂数、棒长、倾角、尘埃带等）
// 用点云生成接近天文摄影质感的星系
// =============================================================
import * as THREE from '../vendor/three.module.js';
import { mulberry32, hashString, gaussian, clamp } from './utils.js';
import { getGlowTexture } from './textures.js';

// -------------------------------------------------------------
// 着色器
// -------------------------------------------------------------
const POINT_VERT = `
uniform float uTime;
uniform float uHighlight;
uniform float uPixelRatio;
attribute vec3 aColor;
attribute float aSize;
attribute float aPhase;
varying vec3 vColor;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float dist = max(-mv.z, 0.1);
  gl_PointSize = clamp(aSize * uPixelRatio * (400.0 / dist), 0.75 * uPixelRatio, 4.6 * uPixelRatio);

  // 极轻微的亮度起伏，避免画面呈现电子游戏式的闪烁
  float breath = 0.95 + 0.05 * sin(uTime * 0.42 + aPhase);
  vColor = aColor * breath * (0.15 + uHighlight * 0.1);

  gl_Position = projectionMatrix * mv;
}
`;

const POINT_FRAG = `
varying vec3 vColor;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.05, d);
  gl_FragColor = vec4(vColor * a * a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const DUST_VERT = `
uniform float uPixelRatio;
uniform float uTime;
attribute float aSize;
attribute float aPhase;
varying float vAlpha;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float dist = max(-mv.z, 0.1);
  gl_PointSize = clamp(aSize * uPixelRatio * (300.0 / dist), 1.0 * uPixelRatio, 15.0 * uPixelRatio);
  vAlpha = 0.72 + 0.12 * sin(uTime * 0.3 + aPhase * 6.283);
  gl_Position = projectionMatrix * mv;
}
`;

const DUST_FRAG = `
uniform float uStrength;
varying float vAlpha;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.08, d);
  a = a * a;
  // 暗色尘埃以普通混合覆盖在星光之上，形成遮挡感
  gl_FragColor = vec4(vec3(0.024, 0.016, 0.011), a * vAlpha * uStrength);
}
`;

// -------------------------------------------------------------
// 默认视觉参数（数据库中 visual 字段可覆盖任意一项）
// -------------------------------------------------------------
const DEFAULTS = {
  shape: 'spiral',
  radius: 8,
  inclination: 40,
  positionAngle: 0,
  arms: 2,
  wind: 3,
  barLength: 0,
  coreColor: '#ffe2b4',
  diskColor: '#c9dcff',
  hiiColor: '#ffa6c4',
  hiiBoost: 1,
  flocculent: false,
  axisRatio: 0.85,
  density: 1,
  dust: null,
  jet: false,
  filaments: false,
  globulars: false,
  companion: null,
  bridge: false,
  tails: false,
  ringRadius: 0.78,
  spokes: false
};

// -------------------------------------------------------------
// 点云构建器
// -------------------------------------------------------------
function createBuilder(rand) {
  const positions = [];
  const colors = [];
  const sizes = [];
  const phases = [];
  let transform = (x, y, z) => [x, y, z];

  return {
    setTransform(fn) {
      transform = fn || ((x, y, z) => [x, y, z]);
    },
    add(x, y, z, r, g, b, size) {
      const [tx, ty, tz] = transform(x, y, z);
      positions.push(tx, ty, tz);
      colors.push(r, g, b);
      sizes.push(size);
      phases.push(rand() * Math.PI * 2);
    },
    toGeometry() {
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geom.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
      geom.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
      geom.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
      geom.computeBoundingSphere();
      return geom;
    }
  };
}

function createPointsMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uHighlight: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    },
    vertexShader: POINT_VERT,
    fragmentShader: POINT_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true
  });
}

// -------------------------------------------------------------
// 旋涡 / 棒旋星系
// -------------------------------------------------------------
function addSpiral(builder, rand, cfg, compact, densityScale = 1) {
  const R = cfg.radius;
  const core = new THREE.Color(cfg.coreColor);
  const disk = new THREE.Color(cfg.diskColor);
  const hii = new THREE.Color(cfg.hiiColor);
  const white = new THREE.Color(1, 1, 1);
  const youngBlue = disk.clone().lerp(white, 0.4);
  const warmStar = disk.clone().lerp(core, 0.55);

  const compactFactor = compact ? 0.68 : 1;
  const diskCount = Math.round(
    5600 * Math.pow(R / 10, 1.45) * (cfg.density || 1) * compactFactor * densityScale
  );
  const arms = Math.max(2, Math.round(cfg.arms || 2));
  const wind = cfg.wind ?? 3;
  const floc = !!cfg.flocculent;
  const hiiBoost = cfg.hiiBoost ?? 1;
  const barLen = (cfg.shape === 'barred' ? (cfg.barLength ?? 0.25) : 0) * R;
  const rIn = Math.max(R * 0.08, barLen * 0.75);

  // 盘面恒星：88% 沿旋臂，12% 均匀分布
  for (let i = 0; i < diskCount; i++) {
    const rad = rIn + (R - rIn) * Math.pow(rand(), 0.58);
    let theta;
    if (rand() < 0.88) {
      const arm = Math.floor(rand() * arms);
      theta = (arm * Math.PI * 2) / arms + wind * Math.log(rad / rIn);
      const t = rad / R;
      const scatter = (floc ? 0.42 : 0.17) * (0.3 + 0.7 * t);
      theta += gaussian(rand) * scatter;
    } else {
      theta = rand() * Math.PI * 2;
    }

    const r = rad * (1 + gaussian(rand) * 0.03);
    const x = Math.cos(theta) * r;
    const y = Math.sin(theta) * r;
    const z = gaussian(rand) * R * (0.012 + 0.03 * Math.exp(-r / (R * 0.22)));

    const t = clamp(r / R, 0, 1);
    const warmMix = Math.pow(clamp(1 - t * 2.1, 0, 1), 1.4) * 0.9;
    let c = disk;
    if (rand() < 0.14) c = youngBlue;
    else if (rand() < 0.12) c = warmStar;

    const brightness = (0.44 + rand() * 0.68) * (1 + warmMix * 0.55);
    const size = 0.7 + rand() * 1.25;

    const cr = (c.r + (core.r - c.r) * warmMix) * brightness;
    const cg = (c.g + (core.g - c.g) * warmMix) * brightness;
    const cb = (c.b + (core.b - c.b) * warmMix) * brightness;
    builder.add(x, y, z, cr, cg, cb, size);

    // 亮蓝星协
    if (rand() < 0.02) {
      builder.add(
        x + gaussian(rand) * R * 0.01,
        y + gaussian(rand) * R * 0.01,
        z + gaussian(rand) * R * 0.004,
        youngBlue.r * 1.4,
        youngBlue.g * 1.4,
        youngBlue.b * 1.4,
        1.2 + rand() * 1.1
      );
    }

    // 粉色 HII 恒星形成区
    if (rand() < 0.012 * hiiBoost) {
      const b = 0.7 + rand() * 0.8;
      builder.add(
        x + gaussian(rand) * R * 0.012,
        y + gaussian(rand) * R * 0.012,
        z + gaussian(rand) * R * 0.005,
        hii.r * b,
        hii.g * b,
        hii.b * b,
        1.2 + rand() * 1.6
      );
    }
  }

  // 中心核球
  const bulgeCount = Math.round(diskCount * 0.2);
  const bulgeR = R * 0.145;
  for (let i = 0; i < bulgeCount; i++) {
    const x = gaussian(rand) * bulgeR;
    const y = gaussian(rand) * bulgeR * 0.9;
    const z = gaussian(rand) * bulgeR * 0.8;
    const t = clamp(Math.hypot(x, y, z) / (bulgeR * 3), 0, 1);
    const brightness = (0.5 + rand() * 0.55) * (1.05 - t * 0.35);
    const mixT = t * 0.45;
    builder.add(
      x,
      y,
      z,
      (core.r * (1 - mixT) + disk.r * mixT) * brightness,
      (core.g * (1 - mixT) + disk.g * mixT) * brightness,
      (core.b * (1 - mixT) + disk.b * mixT) * brightness,
      0.6 + rand() * 0.9
    );
  }

  // 棒结构
  if (barLen > 0) {
    const barCount = Math.round(diskCount * 0.2);
    for (let i = 0; i < barCount; i++) {
      const x = (rand() * 2 - 1) * barLen * 0.92;
      const taper = 1 - (Math.abs(x) / barLen) * 0.5;
      const y = gaussian(rand) * barLen * 0.11 * taper;
      const z = gaussian(rand) * R * 0.032;
      const brightness = 0.55 + rand() * 0.55;
      builder.add(
        x,
        y,
        z,
        ((core.r + disk.r) / 2) * brightness,
        ((core.g + disk.g) / 2) * brightness,
        ((core.b + disk.b) / 2) * brightness,
        0.65 + rand() * 1.1
      );
    }
  }

  // 弥散的星系晕
  const haloCount = Math.round(diskCount * 0.04);
  for (let i = 0; i < haloCount; i++) {
    const theta = rand() * Math.PI * 2;
    const rr = R * (0.7 + Math.pow(rand(), 0.7) * 1.25);
    const u = rand() * 2 - 1;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    const x = Math.cos(theta) * s * rr;
    const y = Math.sin(theta) * s * rr;
    const z = u * rr * 0.55;
    const brightness = 0.12 + rand() * 0.2;
    const c = rand() > 0.5 ? warmStar : disk;
    builder.add(x, y, z, c.r * brightness, c.g * brightness, c.b * brightness, 0.8 + rand() * 1.0);
  }
}

// -------------------------------------------------------------
// 侧视星系（含 M82 的红色喷流）
// -------------------------------------------------------------
function addEdgeon(builder, rand, cfg, compact) {
  const R = cfg.radius;
  const core = new THREE.Color(cfg.coreColor);
  const disk = new THREE.Color(cfg.diskColor);
  const hii = new THREE.Color(cfg.hiiColor);
  const compactFactor = compact ? 0.68 : 1;
  const count = Math.round(6800 * Math.pow(R / 10, 1.5) * (cfg.density || 1) * compactFactor);

  // 薄盘
  const diskCount = Math.round(count * 0.62);
  for (let i = 0; i < diskCount; i++) {
    const r = R * Math.pow(rand(), 0.62);
    const theta = rand() * Math.PI * 2;
    const x = Math.cos(theta) * r;
    const y = Math.sin(theta) * r;
    const z = gaussian(rand) * R * 0.018;
    const t = r / R;
    const warm = Math.pow(1 - t, 1.2) * 0.75;
    const brightness = 0.42 + rand() * 0.62;
    const cr = (disk.r + (core.r - disk.r) * warm) * brightness;
    const cg = (disk.g + (core.g - disk.g) * warm) * brightness;
    const cb = (disk.b + (core.b - disk.b) * warm) * brightness;
    builder.add(x, y, z, cr, cg, cb, 0.7 + rand() * 1.3);

    if (rand() < 0.012 * (cfg.hiiBoost || 1)) {
      builder.add(
        x + gaussian(rand) * R * 0.008,
        y + gaussian(rand) * R * 0.008,
        z,
        hii.r * 0.7,
        hii.g * 0.7,
        hii.b * 0.7,
        1.1 + rand() * 1.4
      );
    }
  }

  // 略厚的老年星族盘
  const thickCount = Math.round(count * 0.14);
  for (let i = 0; i < thickCount; i++) {
    const r = R * Math.pow(rand(), 0.7);
    const theta = rand() * Math.PI * 2;
    const x = Math.cos(theta) * r;
    const y = Math.sin(theta) * r;
    const z = gaussian(rand) * R * 0.05;
    const brightness = 0.22 + rand() * 0.25;
    builder.add(
      x,
      y,
      z,
      ((core.r + disk.r) / 2) * brightness,
      ((core.g + disk.g) / 2) * brightness,
      ((core.b + disk.b) / 2) * brightness,
      1 + rand() * 1.6
    );
  }

  // 明亮核球
  const bulgeCount = Math.round(count * 0.17);
  const bulgeR = R * 0.17;
  for (let i = 0; i < bulgeCount; i++) {
    const x = gaussian(rand) * bulgeR;
    const y = gaussian(rand) * bulgeR;
    const z = gaussian(rand) * bulgeR * 0.85;
    const t = clamp(Math.hypot(x, y, z) / (bulgeR * 3), 0, 1);
    const brightness = (0.55 + rand() * 0.5) * (1 - t * 0.35);
    builder.add(
      x,
      y,
      z,
      core.r * brightness,
      core.g * brightness,
      core.b * brightness,
      0.55 + rand() * 0.8
    );
  }

  // 星系晕
  for (let i = 0; i < Math.round(count * 0.035); i++) {
    const theta = rand() * Math.PI * 2;
    const rr = R * (0.65 + rand() * 1.35);
    const u = (rand() * 2 - 1) * 0.6;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    const brightness = 0.12 + rand() * 0.15;
    builder.add(
      Math.cos(theta) * s * rr,
      Math.sin(theta) * s * rr,
      u * rr,
      core.r * brightness,
      core.g * brightness,
      core.b * brightness,
      0.8 + rand() * 1.0
    );
  }

  // M82：垂直于盘面的红色星风
  if (cfg.filaments) {
    const filColor = new THREE.Color(cfg.filamentColor || cfg.hiiColor);
    const filCount = Math.round(1500 * compactFactor);
    for (let i = 0; i < filCount; i++) {
      const side = rand() < 0.5 ? -1 : 1;
      const z = side * R * (0.18 + 0.95 * Math.pow(rand(), 0.85));
      const spread = R * 0.025 + Math.abs(z) * 0.055;
      const x = gaussian(rand) * spread * (rand() < 0.22 ? 2.6 : 1);
      const y = gaussian(rand) * R * 0.045;
      const fade = 1 - Math.abs(z) / (R * 1.2);
      const brightness = (0.4 + rand() * 0.8) * clamp(fade, 0.15, 1);
      builder.add(
        x,
        y,
        z,
        filColor.r * brightness,
        filColor.g * brightness,
        filColor.b * brightness,
        1.2 + rand() * 2.2
      );
    }
  }
}

// -------------------------------------------------------------
// 椭圆星系（含 M87 喷流与球状星团）
// -------------------------------------------------------------
function addElliptical(builder, rand, cfg, compact, densityScale = 1) {
  const R = cfg.radius;
  const core = new THREE.Color(cfg.coreColor);
  const disk = new THREE.Color(cfg.diskColor);
  const axis = cfg.axisRatio ?? 0.85;
  const compactFactor = compact ? 0.7 : 1;
  const count = Math.round(
    4800 * Math.pow(R / 10, 1.25) * (cfg.density || 1) * compactFactor * densityScale
  );

  for (let i = 0; i < count; i++) {
    const rr = R * Math.pow(rand(), 1.85);
    const u = rand() * 2 - 1;
    const theta = rand() * Math.PI * 2;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    const x = rr * s * Math.cos(theta);
    const y = rr * u * axis;
    const z = rr * s * Math.sin(theta) * 0.92;

    const t = clamp(rr / R, 0, 1);
    const brightness = (0.95 - t * 0.5) * (0.55 + rand() * 0.5);
    const mixT = Math.pow(t, 0.8);
    builder.add(
      x,
      y,
      z,
      (core.r * (1 - mixT) + disk.r * mixT) * brightness,
      (core.g * (1 - mixT) + disk.g * mixT) * brightness,
      (core.b * (1 - mixT) + disk.b * mixT) * brightness,
      0.7 + rand() * 1.3
    );
  }

  // 致密核心
  const coreCount = Math.round(count * 0.08);
  for (let i = 0; i < coreCount; i++) {
    const br = R * 0.045;
    const brightness = 0.8 + rand() * 0.6;
    builder.add(
      gaussian(rand) * br,
      gaussian(rand) * br * axis,
      gaussian(rand) * br * 0.8,
      core.r * brightness,
      core.g * brightness,
      core.b * brightness,
      0.55 + rand() * 0.7
    );
  }

  // 外围弥散晕
  const haloCount = Math.round(count * 0.05);
  for (let i = 0; i < haloCount; i++) {
    const theta = rand() * Math.PI * 2;
    const rr = R * (0.8 + Math.pow(rand(), 0.7) * 1.4);
    const u = (rand() * 2 - 1) * 0.8;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    const brightness = 0.1 + rand() * 0.15;
    builder.add(
      Math.cos(theta) * s * rr,
      u * rr * axis,
      Math.sin(theta) * s * rr * 0.9,
      core.r * brightness,
      core.g * brightness,
      core.b * brightness,
      0.9 + rand() * 1.2
    );
  }

  // 球状星团
  if (cfg.globulars) {
    const n = compact ? 170 : 280;
    for (let i = 0; i < n; i++) {
      const theta = rand() * Math.PI * 2;
      const rr = R * (0.5 + Math.pow(rand(), 0.8) * 2.0);
      const u = (rand() * 2 - 1) * 0.85;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      const brightness = 0.5 + rand() * 0.6;
      const c = core.clone().lerp(new THREE.Color('#ffffff'), 0.4);
      builder.add(
        Math.cos(theta) * s * rr,
        u * rr * axis,
        Math.sin(theta) * s * rr * 0.9,
        c.r * brightness,
        c.g * brightness,
        c.b * brightness,
        1.0 + rand() * 1.1
      );
    }
  }

  // M87：相对论性喷流
  if (cfg.jet) {
    const jetAngle = -0.35;
    const ca = Math.cos(jetAngle);
    const sa = Math.sin(jetAngle);
    const n = compact ? 300 : 480;
    for (let i = 0; i < n; i++) {
      const t = Math.pow(rand(), 0.8);
      const length = R * (0.1 + t * 1.7);
      const spread = R * 0.02 + t * R * 0.05;
      const jx = length;
      const jy = gaussian(rand) * spread;
      const jz = gaussian(rand) * spread * 0.7;
      const brightness = 0.4 + rand() * 0.55;
      const cool = new THREE.Color('#dce9ff');
      const cr = cool.r * brightness;
      const cg = cool.g * brightness;
      const cb = cool.b * brightness;
      const sx = jx * ca - jy * sa;
      const sy = jx * sa + jy * ca;
      builder.add(sx, sy, jz, cr, cg, cb, 0.9 + rand() * 2.0);

      // 反向喷流更暗更短
      if (i < n * 0.12) {
        const len = length * 0.28;
        builder.add(
          -len * ca + jy * 0.3 * sa,
          -len * sa - jy * 0.3 * ca,
          jz,
          cr * 0.35,
          cg * 0.35,
          cb * 0.35,
          0.8 + rand() * 1.2
        );
      }
    }
  }
}

// -------------------------------------------------------------
// 不规则星系（大、小麦哲伦）
// -------------------------------------------------------------
function addIrregular(builder, rand, cfg, compact) {
  const R = cfg.radius;
  const core = new THREE.Color(cfg.coreColor);
  const disk = new THREE.Color(cfg.diskColor);
  const hii = new THREE.Color(cfg.hiiColor);
  const compactFactor = compact ? 0.7 : 1;
  const count = Math.round(3800 * Math.pow(R / 10, 1.2) * (cfg.density || 1) * compactFactor);
  const bar = cfg.barLength ?? 0.4;
  const hasArm = (cfg.arms || 0) >= 1;
  const hiiBoost = cfg.hiiBoost ?? 1;

  // 棒状核心
  const barCount = Math.round(count * 0.35);
  for (let i = 0; i < barCount; i++) {
    const x = gaussian(rand) * R * bar * 0.55;
    const y = gaussian(rand) * R * 0.1;
    const z = gaussian(rand) * R * 0.055;
    const brightness = 0.45 + rand() * 0.55;
    const c = rand() > 0.35 ? core : disk;
    builder.add(
      x,
      y,
      z,
      c.r * brightness,
      c.g * brightness,
      c.b * brightness,
      0.7 + rand() * 1.1
    );
  }

  // 不规则弥散主体
  const blobCount = Math.round(count * 0.38);
  const blobAngle = -0.4;
  const cosA = Math.cos(blobAngle);
  const sinA = Math.sin(blobAngle);
  for (let i = 0; i < blobCount; i++) {
    const rr = R * Math.pow(rand(), 0.65);
    const theta = rand() * Math.PI * 2;
    const x0 = Math.cos(theta) * rr * 1.05;
    const y0 = Math.sin(theta) * rr * 0.55;
    const x = x0 * cosA - y0 * sinA + R * 0.08;
    const y = x0 * sinA + y0 * cosA;
    const z = gaussian(rand) * R * 0.06;
    const brightness = 0.3 + rand() * 0.55;
    builder.add(
      x,
      y,
      z,
      disk.r * brightness,
      disk.g * brightness,
      disk.b * brightness,
      0.8 + rand() * 1.3
    );
    if (rand() < 0.018 * hiiBoost) {
      const b = 0.6 + rand() * 0.8;
      builder.add(x, y, z + gaussian(rand) * R * 0.01, hii.r * b, hii.g * b, hii.b * b, 1.2 + rand() * 1.5);
    }
  }

  // 单条或多条不规则旋臂
  if (hasArm) {
    const armCount = Math.round(count * 0.34);
    for (let i = 0; i < armCount; i++) {
      const t = Math.pow(rand(), 0.7);
      const angle = 0.1 + t * 3.4 + gaussian(rand) * (0.22 + t * 0.25);
      const rad = R * (0.12 + 0.95 * t);
      const thickness = (1 - t) * R * 0.12;
      const x = Math.cos(angle) * rad;
      const y = Math.sin(angle) * rad;
      const z = gaussian(rand) * (thickness + R * 0.02);
      const brightness = 0.35 + rand() * 0.5;
      builder.add(
        x,
        y,
        z,
        disk.r * brightness,
        disk.g * brightness,
        disk.b * brightness,
        0.8 + rand() * 1.2
      );
      if (rand() < 0.025 * hiiBoost) {
        const b = 0.7 + rand() * 0.8;
        builder.add(x, y, z, hii.r * b, hii.g * b, hii.b * b, 1.3 + rand() * 1.8);
      }
    }
  }

  // 外围稀疏星
  const haloCount = Math.round(count * 0.04);
  for (let i = 0; i < haloCount; i++) {
    const theta = rand() * Math.PI * 2;
    const rr = R * (0.7 + rand() * 1.2);
    const brightness = 0.1 + rand() * 0.15;
    builder.add(
      Math.cos(theta) * rr,
      Math.sin(theta) * rr * 0.7,
      gaussian(rand) * R * 0.12,
      disk.r * brightness,
      disk.g * brightness,
      disk.b * brightness,
      0.8 + rand() * 1.0
    );
  }
}

// -------------------------------------------------------------
// 环状星系（车轮）
// -------------------------------------------------------------
function addRing(builder, rand, cfg, compact) {
  const R = cfg.radius;
  const core = new THREE.Color(cfg.coreColor);
  const disk = new THREE.Color(cfg.diskColor);
  const hii = new THREE.Color(cfg.hiiColor);
  const compactFactor = compact ? 0.7 : 1;
  const count = Math.round(5200 * Math.pow(R / 10, 1.35) * (cfg.density || 1) * compactFactor);
  const ringR = R * (cfg.ringRadius ?? 0.78);
  const hiiBoost = cfg.hiiBoost ?? 1;

  // 明亮主环
  const ringCount = Math.round(count * 0.68);
  for (let i = 0; i < ringCount; i++) {
    const angle = rand() * Math.PI * 2;
    const rr = ringR + gaussian(rand) * R * 0.085;
    const x = Math.cos(angle) * rr;
    const y = Math.sin(angle) * rr;
    const z = gaussian(rand) * R * 0.02;
    const brightness = 0.45 + rand() * 0.65;
    const c = rand() < 0.18 ? new THREE.Color('#ffffff') : disk;
    builder.add(x, y, z, c.r * brightness, c.g * brightness, c.b * brightness, 0.75 + rand() * 1.3);

    if (rand() < 0.02 * hiiBoost) {
      const b = 0.7 + rand() * 0.8;
      builder.add(
        x + gaussian(rand) * R * 0.01,
        y + gaussian(rand) * R * 0.01,
        z,
        hii.r * b,
        hii.g * b,
        hii.b * b,
        1.2 + rand() * 1.6
      );
    }
  }

  // 内部暗淡残盘
  const innerCount = Math.round(count * 0.12);
  for (let i = 0; i < innerCount; i++) {
    const rr = R * 0.55 * Math.sqrt(rand());
    const theta = rand() * Math.PI * 2;
    const brightness = 0.16 + rand() * 0.22;
    builder.add(
      Math.cos(theta) * rr,
      Math.sin(theta) * rr,
      gaussian(rand) * R * 0.02,
      disk.r * brightness,
      disk.g * brightness,
      disk.b * brightness,
      0.9 + rand() * 1.4
    );
  }

  // 小核心
  const coreCount = Math.round(count * 0.08);
  for (let i = 0; i < coreCount; i++) {
    const br = R * 0.09;
    const brightness = 0.5 + rand() * 0.45;
    builder.add(
      gaussian(rand) * br,
      gaussian(rand) * br,
      gaussian(rand) * br * 0.6,
      core.r * brightness,
      core.g * brightness,
      core.b * brightness,
      0.6 + rand() * 0.8
    );
  }

  // 放射状轮辐
  if (cfg.spokes) {
    const spokes = 5;
    const spokeCount = Math.round(count * 0.1);
    for (let i = 0; i < spokeCount; i++) {
      const spoke = Math.floor(rand() * spokes);
      const baseAngle = (spoke / spokes) * Math.PI * 2 + 0.3;
      const t = Math.pow(rand(), 0.8);
      const rr = R * (0.16 + t * (ringR / R - 0.08));
      const angle = baseAngle + t * 0.5 + gaussian(rand) * 0.08;
      const brightness = 0.14 + rand() * 0.2;
      builder.add(
        Math.cos(angle) * rr,
        Math.sin(angle) * rr,
        gaussian(rand) * R * 0.02,
        disk.r * brightness,
        disk.g * brightness,
        disk.b * brightness,
        1 + rand() * 1.6
      );
    }
  }
}

// -------------------------------------------------------------
// 相互作用星系对（M51、Arp273）
// -------------------------------------------------------------
function addPair(builder, rand, cfg, compact) {
  addSpiral(builder, rand, cfg, compact, 1);

  const R = cfg.radius;
  const comp = cfg.companion || {};
  const compR = R * (comp.radius ?? 0.28);
  const dist = R * (comp.distance ?? 1.4);
  const angle = ((comp.angle ?? 50) * Math.PI) / 180;
  const cx = Math.cos(angle) * dist;
  const cy = Math.sin(angle) * dist;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  builder.setTransform((x, y, z) => [cx + x * cosA - y * sinA, cy + x * sinA + y * cosA, z]);

  const partnerCfg = {
    ...cfg,
    radius: compR,
    shape: comp.shape === 'elliptical' ? 'elliptical' : 'spiral',
    arms: comp.shape === 'elliptical' ? 0 : 2,
    wind: (cfg.wind ?? 3) * 0.9,
    barLength: 0,
    coreColor: comp.color || cfg.coreColor,
    flocculent: true,
    hiiBoost: (cfg.hiiBoost ?? 1) * 0.8,
    dust: null,
    jet: false,
    globulars: false,
    companion: null,
    bridge: false,
    tails: false,
    filaments: false
  };

  if (comp.shape === 'elliptical') {
    addElliptical(builder, rand, { ...partnerCfg, axisRatio: 0.8 }, compact, 0.7);
  } else {
    addSpiral(builder, rand, partnerCfg, compact, 0.8);
  }

  builder.setTransform(null);

  // 潮汐桥
  if (cfg.bridge) {
    const bridgeColor = new THREE.Color(cfg.diskColor).lerp(new THREE.Color(cfg.coreColor), 0.3);
    const n = Math.round(560 * (compact ? 0.7 : 1));
    for (let i = 0; i < n; i++) {
      const t = 0.08 + rand() * 0.84;
      const spread = R * 0.045 * (0.4 + Math.sin(t * Math.PI));
      const x = cx * t + gaussian(rand) * spread;
      const y = cy * t + gaussian(rand) * spread * 0.9;
      const z = gaussian(rand) * R * 0.02;
      const brightness = (0.2 + rand() * 0.4) * Math.sin(t * Math.PI);
      builder.add(
        x,
        y,
        z,
        bridgeColor.r * brightness,
        bridgeColor.g * brightness,
        bridgeColor.b * brightness,
        0.9 + rand() * 1.4
      );
    }
  }

  return [{ x: cx, y: cy, radius: compR, color: comp.color || cfg.coreColor }];
}

// -------------------------------------------------------------
// 碰撞星系（触须星系）
// -------------------------------------------------------------
function addCollisionTail(builder, rand, R, dir, compact) {
  const n = Math.round(1700 * (compact ? 0.65 : 1));
  const disk = new THREE.Color('#c7d8f2');
  const hii = new THREE.Color('#ff9fc2');
  const p0 = dir < 0 ? [-R * 0.3, R * 0.15] : [R * 0.3, -R * 0.1];
  const p1 = dir < 0 ? [-R * 1.55, R * 1.2] : [R * 1.35, -R * 1.5];
  const p2 = dir < 0 ? [-R * 2.75, R * 0.35] : [R * 2.5, -R * 0.85];

  for (let i = 0; i < n; i++) {
    const t = Math.pow(rand(), 0.7);
    const it = 1 - t;
    const x = it * it * p0[0] + 2 * it * t * p1[0] + t * t * p2[0];
    const y = it * it * p0[1] + 2 * it * t * p1[1] + t * t * p2[1];
    const spread = R * (0.018 + t * 0.13);
    const z = gaussian(rand) * R * 0.06 * t + dir * R * 0.06 * Math.sin(t * Math.PI);
    const brightness = (0.7 - t * 0.32) * (0.6 + rand() * 0.5);
    builder.add(
      x + gaussian(rand) * spread,
      y + gaussian(rand) * spread * 0.8,
      z,
      disk.r * brightness,
      disk.g * brightness,
      disk.b * brightness,
      0.8 + rand() * 1.5
    );

    if (rand() < 0.006) {
      const b = 0.7 + rand() * 0.7;
      builder.add(
        x + gaussian(rand) * spread,
        y + gaussian(rand) * spread,
        z,
        hii.r * b,
        hii.g * b,
        hii.b * b,
        1.2 + rand() * 1.4
      );
    }
  }
}

function addCollision(builder, rand, cfg, compact) {
  const R = cfg.radius;
  const comp = cfg.companion || {};
  const compR = R * (comp.radius ?? 0.8);
  const sep = R * (comp.distance ?? 0.9);
  const angle = ((comp.angle ?? 25) * Math.PI) / 180;
  const cx = Math.cos(angle) * sep;
  const cy = Math.sin(angle) * sep;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  const mainR = R * 0.82;
  const partnerR = compR * 0.85;

  // 主星系
  builder.setTransform((x, y, z) => [
    -cx * 0.5 + x * cosA - y * sinA,
    -cy * 0.5 + x * sinA + y * cosA,
    z
  ]);
  addSpiral(
    builder,
    rand,
    {
      ...cfg,
      radius: mainR,
      shape: 'spiral',
      barLength: 0.08,
      flocculent: true,
      dust: null,
      companion: null,
      bridge: false,
      tails: false,
      filaments: false,
      jet: false
    },
    compact,
    0.7
  );

  // 伴星系
  builder.setTransform((x, y, z) => [
    cx * 0.5 + x * cosA - y * sinA,
    cy * 0.5 + x * sinA + y * cosA,
    z
  ]);
  addSpiral(
    builder,
    rand,
    {
      ...cfg,
      radius: partnerR,
      shape: 'spiral',
      barLength: 0.05,
      flocculent: true,
      dust: null,
      companion: null,
      bridge: false,
      tails: false,
      filaments: false,
      jet: false,
      hiiBoost: (cfg.hiiBoost ?? 1) * 1.2
    },
    compact,
    0.6
  );

  builder.setTransform(null);

  // 碰撞核心的星暴结点
  const burstColor = new THREE.Color(cfg.hiiColor);
  const warm = new THREE.Color('#ffd9a0');
  const n = Math.round(550 * (compact ? 0.7 : 1));
  for (let i = 0; i < n; i++) {
    const x = gaussian(rand) * R * 0.16;
    const y = gaussian(rand) * R * 0.1;
    const z = gaussian(rand) * R * 0.06;
    const c = rand() < 0.55 ? burstColor : warm;
    const brightness = 0.4 + rand() * 0.45;
    builder.add(x, y, z, c.r * brightness, c.g * brightness, c.b * brightness, 0.75 + rand() * 1.3);
  }

  // 两条触须状潮汐尾
  if (cfg.tails) {
    addCollisionTail(builder, rand, R, -1, compact);
    addCollisionTail(builder, rand, R, 1, compact);
  }

  return [
    { x: -cx * 0.5, y: -cy * 0.5, radius: mainR, color: cfg.coreColor },
    { x: cx * 0.5, y: cy * 0.5, radius: partnerR, color: comp.color || cfg.coreColor }
  ];
}

// -------------------------------------------------------------
// 暗尘埃带（用暗色点云叠加，形成遮挡）
// -------------------------------------------------------------
function addDust(spin, cfg, rand, compact) {
  const d = cfg.dust;
  if (!d) return null;

  const R = cfg.radius;
  const type = d.type || 'ring';
  const strength = d.strength ?? 0.8;
  const count = Math.round((type === 'arc' ? 950 : 1700) * (compact ? 0.7 : 1));
  const positions = [];
  const sizes = [];
  const phases = [];
  const angle = ((d.angle ?? 0) * Math.PI) / 180;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const scaleSize = clamp(R / 10, 0.7, 1.5);

  for (let i = 0; i < count; i++) {
    let x = 0;
    let y = 0;

    if (type === 'ring') {
      const a = rand() * Math.PI * 2;
      const rr = R * (d.radius ?? 0.5) + gaussian(rand) * R * (d.thickness ?? 0.08) * 0.65;
      x = Math.cos(a) * rr;
      y = Math.sin(a) * rr;
    } else if (type === 'band') {
      const along = (rand() * 2 - 1) * R * (d.radius ?? 0.9);
      const across = gaussian(rand) * R * (d.thickness ?? 0.1);
      x = along;
      y = across;
    } else {
      const span = (d.span ?? 0.8) * Math.PI * 2;
      const a = Math.PI * 0.1 + rand() * span;
      const rr = R * (d.radius ?? 0.3) + gaussian(rand) * R * 0.035;
      x = Math.cos(a) * rr;
      y = Math.sin(a) * rr * 0.72 + (d.offsetY ?? 0) * R;
    }

    const xr = x * cosA - y * sinA;
    const yr = x * sinA + y * cosA;
    positions.push(xr, yr, gaussian(rand) * R * 0.012);
    sizes.push((4 + rand() * 5.5) * scaleSize);
    phases.push(rand());
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
  geom.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uTime: { value: 0 },
      uStrength: { value: strength }
    },
    vertexShader: DUST_VERT,
    fragmentShader: DUST_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.NormalBlending
  });

  const points = new THREE.Points(geom, material);
  points.renderOrder = 5;
  spin.add(points);
  return points;
}

// -------------------------------------------------------------
// 光晕与盘面雾光
// -------------------------------------------------------------
function addGlowSprite(spin, highlightables, colorHex, scale, opacity, x = 0, y = 0, z = 0) {
  const material = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scale, scale, 1);
  sprite.position.set(x, y, z);
  sprite.renderOrder = 2;
  spin.add(sprite);
  highlightables.push({ type: 'sprite', material, baseOpacity: opacity });
  return sprite;
}

function addGlows(spin, cfg, rand, highlightables, companionCores, compact) {
  const R = cfg.radius;
  const isElliptical = cfg.shape === 'elliptical';

  addGlowSprite(spin, highlightables, cfg.coreColor, R * 0.55, 0.28);
  addGlowSprite(spin, highlightables, cfg.coreColor, R * 1.6, 0.09);
  addGlowSprite(spin, highlightables, cfg.coreColor, R * (isElliptical ? 3.0 : 2.4), 0.035);

  // 盘面雾光：贴在星系盘平面上
  if (!isElliptical) {
    const hazeColor = new THREE.Color(cfg.diskColor).lerp(new THREE.Color(cfg.coreColor), 0.25);
    const material = new THREE.MeshBasicMaterial({
      map: getGlowTexture(),
      color: hazeColor,
      transparent: true,
      opacity: 0.17,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      depthTest: true
    });
    const haze = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    haze.scale.set(R * 1.5, R * 1.5, 1);
    haze.renderOrder = 1;
    spin.add(haze);
    highlightables.push({ type: 'haze', material, baseOpacity: 0.17 });
  }

  // 伴星系的光晕（碰撞星系的核心彼此靠近，避免叠加过曝）
  const collision = cfg.shape === 'collision';
  for (const c of companionCores || []) {
    addGlowSprite(spin, highlightables, c.color, c.radius * 1.1, collision ? 0.13 : 0.22, c.x, c.y, 0);
    addGlowSprite(spin, highlightables, c.color, c.radius * 2.6, collision ? 0.04 : 0.06, c.x, c.y, 0);
  }
}

// -------------------------------------------------------------
// 对外接口：构造一个完整的星系对象
// -------------------------------------------------------------
export function createGalaxyObject(galaxy, options = {}) {
  const compact = !!options.compact;
  const cfg = { ...DEFAULTS, ...(galaxy.visual || {}) };
  const rand = mulberry32(hashString(`galaxy-${galaxy.catalog}-${galaxy.id}`));

  const group = new THREE.Group();
  group.position.set(galaxy.position[0], galaxy.position[1], galaxy.position[2]);

  const spin = new THREE.Group();
  group.add(spin);

  const builder = createBuilder(rand);
  let companionCores = [];

  switch (cfg.shape) {
    case 'edgeon':
      addEdgeon(builder, rand, cfg, compact);
      break;
    case 'elliptical':
      addElliptical(builder, rand, cfg, compact);
      break;
    case 'irregular':
      addIrregular(builder, rand, cfg, compact);
      break;
    case 'ring':
      addRing(builder, rand, cfg, compact);
      break;
    case 'pair':
      companionCores = addPair(builder, rand, cfg, compact);
      break;
    case 'collision':
      companionCores = addCollision(builder, rand, cfg, compact);
      break;
    case 'barred':
    case 'spiral':
    default:
      addSpiral(builder, rand, cfg, compact);
      break;
  }

  const material = createPointsMaterial();
  const points = new THREE.Points(builder.toGeometry(), material);
  points.renderOrder = 0;
  spin.add(points);

  const highlightables = [{ type: 'points', material }];
  addGlows(spin, cfg, rand, highlightables, companionCores, compact);
  const dust = addDust(spin, cfg, rand, compact);

  const R = cfg.radius;
  let pickRadius = R * 1.18;
  if (cfg.companion) {
    const comp = cfg.companion;
    pickRadius = Math.max(
      pickRadius,
      (comp.distance ?? 1.4) * R + (comp.radius ?? 0.3) * R + R * 0.1
    );
  }
  if (cfg.shape === 'collision') pickRadius = R * 1.55;
  if (cfg.shape === 'elliptical' && cfg.jet) pickRadius = R * 1.35;

  const pickMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 12, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  pickMesh.scale.setScalar(pickRadius);
  pickMesh.userData.galaxyId = galaxy.id;
  group.add(pickMesh);

  const spinSpeed = (0.004 + rand() * 0.007) * (rand() < 0.5 ? -1 : 1);

  return {
    galaxy,
    group,
    spin,
    pickMesh,
    pickRadius,
    highlightables,
    dust,
    config: cfg,
    spinSpeed,
    labelOffset: cfg.labelOffset || [0, 0],
    boundsRadius: pickRadius
  };
}
