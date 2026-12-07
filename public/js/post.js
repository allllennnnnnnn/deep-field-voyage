// =============================================================
// HDR 合成：先把星系点云累加进浮点缓冲，再统一做色调映射
// 这样核心的加性星光不会在绘制阶段就削顶成纯白
// =============================================================
import * as THREE from '../vendor/three.module.js';

const QUAD_VERT = `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const QUAD_FRAG = `
uniform sampler2D tDiffuse;
uniform float uExposure;
varying vec2 vUv;

// ACES 近似曲线（Narkowicz 2015），用于压缩高光、保留色相
vec3 acesTone(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

vec3 linearToSRGB(vec3 c) {
  return mix(
    c * 12.92,
    1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055,
    step(vec3(0.0031308), c)
  );
}

void main() {
  vec3 color = texture2D(tDiffuse, vUv).rgb * uExposure;
  color = acesTone(color);
  color = linearToSRGB(color);
  gl_FragColor = vec4(color, 1.0);
}
`;

export class PostPipeline {
  constructor(renderer, { exposure = 1.1 } = {}) {
    this.renderer = renderer;

    this.target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
      samples: 2
    });
    this.target.texture.colorSpace = THREE.LinearSRGBColorSpace;

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.target.texture },
        uExposure: { value: exposure }
      },
      vertexShader: QUAD_VERT,
      fragmentShader: QUAD_FRAG,
      depthTest: false,
      depthWrite: false
    });

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    quad.frustumCulled = false;
    this.scene.add(quad);
  }

  setSize(width, height, pixelRatio) {
    const w = Math.max(1, Math.floor(width * pixelRatio));
    const h = Math.max(1, Math.floor(height * pixelRatio));
    this.target.setSize(w, h);
  }

  render(scene, camera) {
    const renderer = this.renderer;
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.target.dispose();
    this.material.dispose();
    this.scene.children.forEach((child) => child.geometry?.dispose());
  }
}
