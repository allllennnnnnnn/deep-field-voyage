// =============================================================
// 宇宙总览场景
// 负责布置 22 个星系、背景星空、悬停高亮与拾取
// 星系盘在建模时位于局部 XY 平面（法线为 +Z），
// 这里依据「相对初始镜头的倾角」把它们摆到正确姿态
// =============================================================
import * as THREE from '../vendor/three.module.js';
import { createGalaxyObject } from './galaxyBuilder.js';
import {
  createStarfield,
  createNebulae,
  updateScenery,
  setSceneryPixelRatio
} from './scenery.js';

// 初始镜头（总览视角），main.js 也使用这一组数据
export const UNIVERSE_HOME = {
  position: [0, 122, 480],
  target: [0, 2, 0]
};

const Z_AXIS = new THREE.Vector3(0, 0, 1);
const UP = new THREE.Vector3(0, 1, 0);
const SIDE = new THREE.Vector3(1, 0, 0);
const _view = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _normal = new THREE.Vector3();

export class UniverseView {
  constructor({ galaxies, compact = false, pixelRatio = 1 }) {
    this.scene = new THREE.Scene();
    this.compact = compact;
    this.pixelRatio = pixelRatio;
    this.objects = [];
    this.byId = new Map();
    this.pickMeshes = [];
    this.labels = [];
    this._hovered = null;

    // 用于计算倾角的参考视点：镜头从该点望向星系
    this._reference = new THREE.Vector3(...UNIVERSE_HOME.position);

    this.background = new THREE.Group();
    this.background.add(
      createStarfield({
        count: compact ? 3400 : 5400,
        radius: 1900,
        pixelRatio,
        seed: 42,
        brightness: 1
      })
    );
    this.background.add(
      createNebulae({ pixelRatio, seed: 23, count: compact ? 3 : 5, opacity: 0.62 })
    );
    this.scene.add(this.background);

    for (const galaxy of galaxies) {
      this._addGalaxy(galaxy);
    }
  }

  _addGalaxy(galaxy) {
    const entry = createGalaxyObject(galaxy, { compact: this.compact });
    const visual = galaxy.visual || {};
    const inclination = THREE.MathUtils.degToRad(visual.inclination ?? 40);
    const roll = THREE.MathUtils.degToRad(visual.positionAngle ?? 0);

    // 从星系指向参考镜头的方向，就是「正对镜头」的方向
    _view.copy(this._reference).sub(entry.group.position).normalize();

    // 选一根与视线垂直的轴，把盘面法线掀转 inclination 度
    _axis.copy(Math.abs(_view.y) > 0.96 ? SIDE : UP).cross(_view).normalize();
    _normal.copy(_view).applyAxisAngle(_axis, inclination);

    entry.group.quaternion.setFromUnitVectors(Z_AXIS, _normal);
    entry.group.rotateZ(roll);

    entry.highlight = 0;
    entry.targetHighlight = 0;

    const R = entry.config.radius;
    const offset = entry.labelOffset || [0, 0];
    entry.labelPosition = new THREE.Vector3(
      offset[0] || 0,
      offset[1] || 0,
      0
    ).add(entry.group.position);

    this.scene.add(entry.group);
    this.objects.push(entry);
    this.byId.set(entry.galaxy.id, entry);
    this.pickMeshes.push(entry.pickMesh);
    this.labels.push({
      id: entry.galaxy.id,
      name: entry.galaxy.name,
      catalog: entry.galaxy.catalog,
      position: entry.labelPosition,
      radius: entry.pickRadius
    });
  }

  find(id) {
    return this.byId.get(id) || null;
  }

  getPosition(id, target = new THREE.Vector3()) {
    const entry = this.find(id);
    if (!entry) return target.set(0, 0, 0);
    return target.copy(entry.group.position);
  }

  // 鼠标悬停 / 搜索聚焦共用的高亮目标
  setHover(id) {
    this._hovered = id || null;
    for (const entry of this.objects) {
      entry.targetHighlight = entry.galaxy.id === this._hovered ? 1 : 0;
    }
  }

  get hoveredId() {
    return this._hovered;
  }

  raycast(raycaster) {
    const hits = raycaster.intersectObjects(this.pickMeshes, false);
    if (!hits.length) return null;
    return this.byId.get(hits[0].object.userData.galaxyId) || null;
  }

  update(dt, time) {
    updateScenery(this.background, time);

    // 指数趋近，避免高亮生硬地跳变
    const k = 1 - Math.exp(-dt * 5.2);
    for (const entry of this.objects) {
      entry.spin.rotation.z += entry.spinSpeed * dt;
      entry.highlight += (entry.targetHighlight - entry.highlight) * k;
      const h = entry.highlight;

      for (const item of entry.highlightables) {
        if (item.type === 'points') {
          item.material.uniforms.uTime.value = time;
          item.material.uniforms.uHighlight.value = h;
        } else if (item.type === 'haze') {
          item.material.opacity = item.baseOpacity * (1 + h * 1.5);
        } else {
          item.material.opacity = item.baseOpacity * (1 + h * 0.85);
        }
      }

      if (entry.dust) {
        entry.dust.material.uniforms.uTime.value = time;
      }
    }
  }

  setPixelRatio(pixelRatio) {
    this.pixelRatio = pixelRatio;
    setSceneryPixelRatio(this.background, pixelRatio);
    for (const entry of this.objects) {
      for (const item of entry.highlightables) {
        if (item.type === 'points') {
          item.material.uniforms.uPixelRatio.value = pixelRatio;
        }
      }
      if (entry.dust) {
        entry.dust.material.uniforms.uPixelRatio.value = pixelRatio;
      }
    }
  }

  dispose() {
    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of materials) mat.dispose();
      }
    });
    this.objects.length = 0;
    this.byId.clear();
    this.pickMeshes.length = 0;
    this.labels.length = 0;
  }
}
