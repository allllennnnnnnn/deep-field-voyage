// =============================================================
// 深空背景：微弱闪烁星点、淡星云、银河带
// =============================================================
import * as THREE from '../vendor/three.module.js';
import { mulberry32, hashString, gaussian } from './utils.js';
import { createNebulaTexture } from './textures.js';

const STAR_VERT = `
uniform float uTime;
uniform float uPixelRatio;
uniform float uSize;
uniform float uTwinkle;
attribute float aSize;
attribute float aPhase;
attribute float aSpeed;
attribute vec3 aColor;
varying vec3 vColor;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float twinkle = 1.0 - uTwinkle + uTwinkle * (0.5 + 0.5 * sin(uTime * aSpeed + aPhase));
  vColor = aColor * twinkle;
  gl_PointSize = aSize * uSize * uPixelRatio;
}
`;

const STAR_FRAG = `
varying vec3 vColor;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.03, d);
  gl_FragColor = vec4(vColor * a * a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function createStarMaterial(pixelRatio) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uSize: { value: 1.0 },
      uTwinkle: { value: 0.22 }
    },
    vertexShader: STAR_VERT,
    fragmentShader: STAR_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false
  });
}

function buildPoints({ positions, colors, sizes, phases, speeds, pixelRatio, size = 1, twinkle = 0.22 }) {
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geom.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geom.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

  const mat = createStarMaterial(pixelRatio);
  mat.uniforms.uSize.value = size;
  mat.uniforms.uTwinkle.value = twinkle;

  const points = new THREE.Points(geom, mat);
  points.renderOrder = -10;
  points.frustumCulled = false;
  points.userData.isBackground = true;
  return points;
}

// 全天天球星点
export function createStarfield({ count = 3000, radius = 1200, pixelRatio = 1, seed = 7, brightness = 1 }) {
  const rand = mulberry32(hashString(`stars-${seed}`));
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    // 均匀分布在天球上
    const u = rand() * 2 - 1;
    const theta = rand() * Math.PI * 2;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    const r = radius * (0.72 + rand() * 0.28);

    positions[i * 3] = s * Math.cos(theta) * r;
    positions[i * 3 + 1] = u * r * 0.9;
    positions[i * 3 + 2] = s * Math.sin(theta) * r;

    // 大部分冷白，少量蓝白与暖黄
    const roll = rand();
    if (roll < 0.14) color.set('#b8ccff');
    else if (roll < 0.26) color.set('#ffe3c2');
    else color.set('#e9f0f8');
    const lum = (0.35 + Math.pow(rand(), 2.4) * 0.95) * brightness;
    color.multiplyScalar(lum);

    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;

    sizes[i] = 0.7 + Math.pow(rand(), 2.2) * 2.0;
    phases[i] = rand() * Math.PI * 2;
    speeds[i] = 0.25 + rand() * 1.15;
  }

  return buildPoints({
    positions,
    colors,
    sizes,
    phases,
    speeds,
    pixelRatio,
    size: 1,
    twinkle: 0.24
  });
}

// 星系内部的银河带：身处星系盘内看到的微弱星带
export function createGalacticBand({ count = 1400, pixelRatio = 1, seed = 3 }) {
  const rand = mulberry32(hashString(`band-${seed}`));
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 620 + rand() * 130;
    const y = gaussian(rand) * 42;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(angle) * radius;

    color.set(rand() > 0.82 ? '#ffe3c4' : '#dbe6f3');
    const lum = 0.16 + Math.pow(rand(), 1.8) * 0.42;
    color.multiplyScalar(lum);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;

    sizes[i] = 0.6 + Math.pow(rand(), 2) * 1.2;
    phases[i] = rand() * Math.PI * 2;
    speeds[i] = 0.2 + rand() * 0.7;
  }

  const points = buildPoints({
    positions,
    colors,
    sizes,
    phases,
    speeds,
    pixelRatio,
    size: 1,
    twinkle: 0.3
  });
  points.rotation.x = 1.02;
  points.rotation.z = 0.36;
  return points;
}

// 大尺度淡星云，提供极浅的层次感
export function createNebulae({ pixelRatio = 1, seed = 11, count = 5, opacity = 1 }) {
  const rand = mulberry32(hashString(`nebula-field-${seed}`));
  const group = new THREE.Group();
  const palette = ['#3c4c66', '#5e4652', '#2f4b56', '#4b4a63', '#5a4a3d'];
  const dir = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    const tex = createNebulaTexture(palette[i % palette.length], `${seed}-${i}`);
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.16 * opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false
    });
    const sprite = new THREE.Sprite(mat);

    const theta = rand() * Math.PI * 2;
    const u = rand() * 1.6 - 0.8;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    dir.set(s * Math.cos(theta), u * 0.7, s * Math.sin(theta)).multiplyScalar(850 + rand() * 250);
    sprite.position.copy(dir);
    const scale = 380 + rand() * 420;
    sprite.scale.set(scale, scale * (0.7 + rand() * 0.5), 1);
    sprite.material.rotation = rand() * Math.PI * 2;
    sprite.renderOrder = -9;
    group.add(sprite);
  }

  group.userData.pixelRatio = pixelRatio;
  return group;
}

// 统一更新背景动画
export function updateScenery(group, time) {
  group.traverse((obj) => {
    if (obj.isPoints && obj.material && obj.material.uniforms && obj.material.uniforms.uTime) {
      obj.material.uniforms.uTime.value = time;
    }
  });
}

export function setSceneryPixelRatio(group, pixelRatio) {
  group.traverse((obj) => {
    if (obj.isPoints && obj.material && obj.material.uniforms && obj.material.uniforms.uPixelRatio) {
      obj.material.uniforms.uPixelRatio.value = pixelRatio;
    }
  });
}
