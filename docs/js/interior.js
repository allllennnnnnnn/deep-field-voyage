// =============================================================
// 星系内部场景
// 每颗星系进入后呈现一个代表恒星系：中心恒星 + 程序化行星
// 行星沿极缓的轨道运行，可点击查看资料与留言
// =============================================================
import * as THREE from '../vendor/three.module.js';
import { mulberry32, hashString } from './utils.js';
import {
  createPlanetTextures,
  createRingTexture,
  createStarTexture,
  getGlowTexture
} from './textures.js';
import {
  createStarfield,
  createGalacticBand,
  createNebulae,
  updateScenery,
  setSceneryPixelRatio
} from './scenery.js';

const DEG = Math.PI / 180;

function makeOrbitLine(radius, color) {
  const segments = 180;
  const positions = new Float32Array((segments + 1) * 3);
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    positions[i * 3] = Math.cos(a) * radius;
    positions[i * 3 + 1] = Math.sin(a) * radius;
    positions[i * 3 + 2] = 0;
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.085,
    depthWrite: false
  });
  const line = new THREE.Line(geom, mat);
  line.renderOrder = -1;
  return line;
}

// 环的 UV 需要按半径重新映射，才能让纹理沿半径方向展开
function remapRingUV(geometry, inner, outer) {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r = Math.hypot(x, y);
    uv.setXY(i, Math.min(1, Math.max(0, (r - inner) / (outer - inner))), 0.5);
  }
  uv.needsUpdate = true;
}

export class InteriorView {
  constructor({ galaxy, planets, compact = false, pixelRatio = 1, aspect = 1.6 }) {
    this.galaxy = galaxy;
    this.planets = planets;
    this.compact = compact;
    this.pixelRatio = pixelRatio;
    this.aspect = aspect;
    this.byId = new Map();
    this.entries = [];
    this.pickMeshes = [];
    this.labels = [];
    this.textures = [];
    this._hovered = null;
    this._world = new THREE.Vector3();

    // 让整个行星系在竖屏上也能完整入镜
    const tanHalf = Math.tan((55 / 2) * DEG);
    this.homeDistance = Math.max(46, 23 / (tanHalf * Math.max(aspect, 0.28)));

    this.scene = new THREE.Scene();

    // ---------- 背景：身处星系盘内的夜空 ----------
    this.background = new THREE.Group();
    this.background.add(
      createStarfield({
        count: compact ? 2200 : 3600,
        radius: 900,
        pixelRatio,
        seed: galaxy.id * 31 + 5,
        brightness: 1.1
      })
    );
    this.background.add(
      createGalacticBand({
        count: compact ? 900 : 1500,
        pixelRatio,
        seed: galaxy.id * 17 + 3
      })
    );
    this.background.add(
      createNebulae({
        pixelRatio,
        seed: galaxy.id * 7 + 9,
        count: compact ? 2 : 3,
        opacity: 0.45
      })
    );
    this.scene.add(this.background);

    // ---------- 中心恒星 ----------
    const coreColor = new THREE.Color(galaxy.visual?.coreColor || '#ffe2b4');
    const starColor = coreColor.clone().lerp(new THREE.Color('#ffffff'), 0.35);
    this.starRadius = 2.0;

    const starGroup = new THREE.Group();
    const starTexture = createStarTexture(`#${starColor.getHexString()}`, `star-${galaxy.id}`);
    this._collectTexture(starTexture);
    this.starMesh = new THREE.Mesh(
      new THREE.SphereGeometry(this.starRadius, 48, 32),
      new THREE.MeshBasicMaterial({ map: starTexture })
    );
    starGroup.add(this.starMesh);

    const glowDefs = [
      { scale: 4.6, opacity: 0.42 },
      { scale: 13, opacity: 0.14 },
      { scale: 34, opacity: 0.05 }
    ];
    for (const def of glowDefs) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: getGlowTexture(),
          color: starColor,
          transparent: true,
          opacity: def.opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          depthTest: false
        })
      );
      sprite.scale.set(def.scale, def.scale, 1);
      sprite.renderOrder = 2;
      starGroup.add(sprite);
    }
    this.scene.add(starGroup);

    // ---------- 光照 ----------
    const lightColor = coreColor.clone().lerp(new THREE.Color('#fff6ea'), 0.35);
    const sunLight = new THREE.PointLight(lightColor, 2.4, 0, 0);
    sunLight.position.set(0, 0, 0);
    this.scene.add(sunLight);
    this.scene.add(new THREE.AmbientLight(0x8fa4c4, 0.16));

    // ---------- 行星 ----------
    const planetGroup = new THREE.Group();
    this.scene.add(planetGroup);

    const baseAngle = (galaxy.id * 47) % 360;
    planets.forEach((planet, index) => {
      const rand = mulberry32(hashString(`orbit-${galaxy.id}-${planet.id}`));
      const textures = createPlanetTextures(planet);
      this._collectTexture(textures.map);
      if (textures.emissiveMap) this._collectTexture(textures.emissiveMap);

      const orbitPlane = new THREE.Group();
      orbitPlane.rotation.x = (rand() - 0.5) * 7 * DEG;
      orbitPlane.rotation.z = (rand() - 0.5) * 5 * DEG;
      const guide = makeOrbitLine(planet.orbit, 0x8ea6c8);
      orbitPlane.add(guide);

      const pivot = new THREE.Group();
      orbitPlane.add(pivot);
      planetGroup.add(orbitPlane);

      const tilt = new THREE.Group();
      tilt.rotation.z = (planet.kind === 'gas' ? 8 : 18 + rand() * 14) * DEG;
      pivot.add(tilt);

      const material = new THREE.MeshStandardMaterial({
        map: textures.map,
        roughness: textures.roughness,
        metalness: 0,
        emissive: new THREE.Color('#ffffff'),
        emissiveMap: textures.emissiveMap || null,
        emissiveIntensity: textures.emissiveMap ? 0.75 : 0
      });

      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), material);
      mesh.scale.setScalar(planet.size);
      mesh.userData.planetId = planet.id;
      tilt.add(mesh);

      if (planet.ring) {
        const inner = planet.size * 1.32;
        const outer = planet.size * 2.3;
        const ringTex = createRingTexture(planet.colorA, planet.colorB, planet.id);
        this._collectTexture(ringTex);
        const ringGeom = new THREE.RingGeometry(inner, outer, 160, 4);
        remapRingUV(ringGeom, inner, outer);
        const ring = new THREE.Mesh(
          ringGeom,
          new THREE.MeshBasicMaterial({
            map: ringTex,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
            depthWrite: false
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.renderOrder = 1;
        tilt.add(ring);
      }

      // 极淡的行星辉光，只用于让边缘显得柔和
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: getGlowTexture(),
          color: new THREE.Color(planet.colorA),
          transparent: true,
          opacity: 0.12,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          depthTest: false
        })
      );
      const glowScale = planet.size * 4.6;
      glow.scale.set(glowScale, glowScale, 1);
      glow.renderOrder = 2;
      pivot.add(glow);

      // 放大的透明拾取球，让点击更容易
      const pick = new THREE.Mesh(
        new THREE.SphereGeometry(1, 12, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      pick.scale.setScalar(planet.size * 1.9 + 0.35);
      pick.userData.planetId = planet.id;
      pivot.add(pick);
      this.pickMeshes.push(pick);

      const angle = (baseAngle * DEG) + (index / Math.max(1, planets.length)) * Math.PI * 2;
      const spinSpeed = 0.05 + rand() * 0.09;
      const orbitSpeed = (0.016 + rand() * 0.012) * (14 / (planet.orbit + 6));

      const entry = {
        planet,
        orbitPlane,
        pivot,
        tilt,
        mesh,
        glow,
        glowBase: 0.12,
        highlight: 0,
        targetHighlight: 0,
        angle,
        orbitSpeed,
        spinSpeed,
        labelPosition: new THREE.Vector3()
      };
      this.entries.push(entry);
      this.byId.set(planet.id, entry);
      this.labels.push({
        id: planet.id,
        name: planet.name,
        kind: planet.kind,
        position: entry.labelPosition,
        radius: planet.ring ? planet.size * 2.35 : planet.size
      });
    });

    this.updatePlanets(0);
  }

  _collectTexture(tex) {
    if (tex) this.textures.push(tex);
  }

  find(id) {
    return this.byId.get(id) || null;
  }

  getPlanet(id) {
    return this.find(id)?.planet || null;
  }

  getPlanetPosition(id, target = new THREE.Vector3()) {
    const entry = this.find(id);
    if (!entry) return target.set(0, 0, 0);
    return entry.pivot.getWorldPosition(target);
  }

  planetFocusDistance(planet) {
    const size = planet?.size ?? 0.6;
    if (!planet?.ring) return Math.max(2.4, size * 4.2);
    const outer = size * 2.35;
    const tanHalf = Math.tan((55 / 2) * DEG);
    const tanWidth = tanHalf * Math.max(this.aspect, 0.3);
    const fitHeight = outer / (tanHalf * 0.65);
    const fitWidth = outer / (tanWidth * 0.72);
    return Math.max(4.2, fitHeight, fitWidth);
  }

  setHover(id) {
    this._hovered = id || null;
    for (const entry of this.entries) {
      entry.targetHighlight = entry.planet.id === this._hovered ? 1 : 0;
    }
  }

  setPixelRatio(pixelRatio) {
    this.pixelRatio = pixelRatio;
    setSceneryPixelRatio(this.background, pixelRatio);
  }

  raycast(raycaster) {
    const hits = raycaster.intersectObjects(this.pickMeshes, false);
    if (!hits.length) return null;
    return this.byId.get(hits[0].object.userData.planetId) || null;
  }

  updatePlanets(dt) {
    for (const entry of this.entries) {
      entry.angle += entry.orbitSpeed * dt;
      entry.pivot.position.set(
        Math.cos(entry.angle) * entry.planet.orbit,
        Math.sin(entry.angle) * entry.planet.orbit,
        0
      );
      entry.mesh.rotation.y += entry.spinSpeed * dt;

      this._world.set(0, 0, 0);
      entry.pivot.getWorldPosition(this._world);
      entry.labelPosition.copy(this._world);
    }
  }

  update(dt, time) {
    updateScenery(this.background, time);
    this.updatePlanets(dt);
    if (this.starMesh) this.starMesh.rotation.y += dt * 0.006;

    const k = 1 - Math.exp(-dt * 6);
    for (const entry of this.entries) {
      entry.highlight += (entry.targetHighlight - entry.highlight) * k;
      entry.glow.material.opacity = entry.glowBase * (1 + entry.highlight * 1.4);
    }
  }

  dispose() {
    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of materials) {
          // 星云贴图随场景一起释放；共享的辉光贴图不在此释放
          if (mat.isSpriteMaterial && mat.map && mat.map !== getGlowTexture()) {
            mat.map.dispose();
          }
          mat.dispose();
        }
      }
    });
    for (const tex of this.textures) tex.dispose();
    this.textures.length = 0;
    this.entries.length = 0;
    this.byId.clear();
    this.pickMeshes.length = 0;
    this.labels.length = 0;
  }
}
