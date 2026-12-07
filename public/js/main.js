// =============================================================
// 入口：渲染器、相机、总览 / 内部场景切换、搜索与留言交互
// =============================================================
import * as THREE from '../vendor/three.module.js';
import { OrbitCam } from './controls.js';
import { api } from './api.js';
import { UniverseView, UNIVERSE_HOME } from './universe.js';
import { InteriorView } from './interior.js';
import { UI } from './ui.js';
import { PostPipeline } from './post.js';
import { clamp, easeInOutCubic, isCompactDevice } from './utils.js';

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FLIGHT_DURATION = REDUCED_MOTION ? 0.05 : 1.55;
const HOME_TARGET = new THREE.Vector3(...UNIVERSE_HOME.target);
const HOME_POSITION = new THREE.Vector3(...UNIVERSE_HOME.position);

const canvas = document.getElementById('scene');
const compact = isCompactDevice();

const world = {
  galaxies: [],
  galaxyById: new Map(),
  planetIndex: new Map(),
  universeView: null,
  interiorView: null,
  interiorGalaxy: null,
  mode: 'universe',
  busy: false,
  flight: null,
  savedUniverse: null,
  hoverId: null,
  focusPlanetId: null,
  modalPlanetId: null,
  planetsReady: Promise.resolve()
};

const ui = new UI({
  onSearch: handleSearch,
  onModalClose: handleModalClose,
  onBack: leaveGalaxy
});
ui.onCommentSubmit = (content, planet) => api.postMessage(planet.id, content);

let renderer = null;
let post = null;
let camera = null;
let controls = null;
let activeView = null;
let raycaster = null;
let clock = null;

let elapsed = 0;
let pointerActive = false;
let labelHoverId = null;
let press = null;
const activePointers = new Set();
const pointerNdc = new THREE.Vector2();
const tmpVec = new THREE.Vector3();
const tmpTarget = new THREE.Vector3();

// -------------------------------------------------------------
// 交互监听
// -------------------------------------------------------------
canvas.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') return;
  const rect = canvas.getBoundingClientRect();
  pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  pointerActive = true;
});

canvas.addEventListener('pointerleave', () => {
  pointerActive = false;
});

canvas.addEventListener('pointerdown', (event) => {
  activePointers.add(event.pointerId);
  if (!event.isPrimary || activePointers.size > 1) {
    press = null;
    return;
  }
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  press = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    time: performance.now()
  };
});

function endPointer(event) {
  activePointers.delete(event.pointerId);
  if (!press || press.id !== event.pointerId) return;
  const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y);
  const held = performance.now() - press.time;
  press = null;
  if (moved > 7 || held > 650) return;
  if (world.busy || world.flight || ui.modalOpen) return;
  handleSceneClick(event.clientX, event.clientY);
}

canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', (event) => {
  activePointers.delete(event.pointerId);
  press = null;
});

window.addEventListener('resize', onResize);

// -------------------------------------------------------------
// 启动
// -------------------------------------------------------------
boot();

async function boot() {
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
  } catch (error) {
    ui.showLoadingError('当前浏览器无法初始化 WebGL，请更换支持 WebGL 的浏览器。');
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(0x02040a, 1);
  // 线性输出到 HDR 缓冲，由 post.js 统一做 ACES 与 sRGB 编码
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  post = new PostPipeline(renderer, { exposure: 1.1 });
  post.setSize(window.innerWidth, window.innerHeight, renderer.getPixelRatio());

  camera = new THREE.PerspectiveCamera(
    55,
    window.innerWidth / window.innerHeight,
    0.1,
    4000
  );
  camera.position.copy(HOME_POSITION);

  const homeDistance = HOME_POSITION.distanceTo(HOME_TARGET);
  controls = new OrbitCam(camera, canvas, {
    radius: homeDistance,
    minDistance: 80,
    maxDistance: 1000,
    rotateSpeed: compact ? 0.0034 : 0.0038,
    zoomSpeed: 0.0011,
    damping: 5.2
  });
  controls.setView(HOME_POSITION, HOME_TARGET);

  raycaster = new THREE.Raycaster();
  clock = new THREE.Clock();

  try {
    const galaxies = await api.listGalaxies();
    world.galaxies = galaxies;
    world.galaxyById = new Map(galaxies.map((g) => [g.id, g]));

    const universe = new UniverseView({
      galaxies,
      compact,
      pixelRatio: renderer.getPixelRatio()
    });
    world.universeView = universe;
    activeView = universe;

    bindUniverseLabels();
    ui.setModeUniverse();
    world.planetsReady = loadAllPlanets();

    if (new URLSearchParams(window.location.search).has('debug')) {
      window.__deepfield = {
        world,
        ui,
        enterGalaxy,
        switchInterior,
        leaveGalaxy,
        focusPlanet,
        openPlanet,
        handleSearch,
        get camera() {
          return camera;
        },
        get controls() {
          return controls;
        }
      };
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => ui.finishLoading());
    });
    animate();
  } catch (error) {
    ui.showLoadingError(error?.message || '星图数据读取失败');
  }
}

function animate() {
  requestAnimationFrame(animate);
  if (!activeView) return;

  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  activeView.update(dt, elapsed);

  updateFocusTarget();

  if (world.flight) {
    updateFlight(dt);
  } else {
    controls.update(dt);
  }

  updateHover();

  ui.updateLabels(camera, window.innerWidth, window.innerHeight);
  post.render(activeView.scene, camera);
}

// -------------------------------------------------------------
// 相机飞行
// -------------------------------------------------------------
function flyCamera(fromPos, fromTarget, toPos, toTarget, duration) {
  return new Promise((resolve) => {
    controls.enabled = false;
    world.flight = {
      fromPos: fromPos.clone(),
      toPos: toPos.clone(),
      fromTarget: fromTarget.clone(),
      toTarget: toTarget.clone(),
      t: 0,
      duration,
      resolve
    };
  });
}

function updateFlight(dt) {
  const flight = world.flight;
  flight.t += dt;
  const k = clamp(flight.t / flight.duration, 0, 1);
  const eased = easeInOutCubic(k);

  camera.position.lerpVectors(flight.fromPos, flight.toPos, eased);
  tmpTarget.lerpVectors(flight.fromTarget, flight.toTarget, eased);
  camera.lookAt(tmpTarget);

  if (k >= 1) {
    const resolve = flight.resolve;
    world.flight = null;
    controls.enabled = true;
    controls.setView(flight.toPos, flight.toTarget);
    resolve();
  }
}

function updateFocusTarget() {
  if (world.mode !== 'interior' || !world.focusPlanetId || !world.interiorView) return;
  const pos = world.interiorView.getPlanetPosition(world.focusPlanetId, tmpVec);
  if (!pos) return;

  // 手机端弹出底部面板时，把行星抬到画面上半部
  if (ui.modalOpen && window.innerWidth <= 900) {
    pos.y -= controls.radius * 0.22;
  }
  controls.target.copy(pos);
}

// -------------------------------------------------------------
// 悬停与点击
// -------------------------------------------------------------
function applyHover(id) {
  if (world.hoverId === id) return;
  world.hoverId = id;
  if (world.mode === 'universe') {
    world.universeView?.setHover(id);
  } else {
    world.interiorView?.setHover(id);
  }
  ui.setLabelHover(id);
  canvas.classList.toggle('is-hovering', id != null);
}

function updateHover() {
  if (world.busy || world.flight || ui.modalOpen) {
    applyHover(null);
    return;
  }

  if (labelHoverId != null) {
    applyHover(labelHoverId);
    return;
  }

  if (!pointerActive || canvas.classList.contains('is-grabbing')) {
    applyHover(null);
    return;
  }

  raycaster.setFromCamera(pointerNdc, camera);
  const hit = activeView.raycast(raycaster);
  const id = hit
    ? world.mode === 'universe'
      ? hit.galaxy.id
      : hit.planet.id
    : null;
  applyHover(id);
}

function handleSceneClick(clientX, clientY) {
  if (!activeView) return;
  const rect = canvas.getBoundingClientRect();
  pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);

  if (world.mode === 'universe') {
    const entry = world.universeView.raycast(raycaster);
    if (entry) enterGalaxy(entry.galaxy.id);
    return;
  }

  const hit = world.interiorView.raycast(raycaster);
  if (hit) {
    openPlanet(hit.planet);
  } else if (world.focusPlanetId) {
    resetInteriorView(true);
  }
}

// -------------------------------------------------------------
// 场景切换
// -------------------------------------------------------------
async function enterGalaxy(galaxyId, options = {}) {
  if (world.busy || world.mode !== 'universe') return false;
  const entry = world.universeView.find(galaxyId);
  if (!entry) return false;

  world.busy = true;
  try {
    await ensurePlanets(galaxyId);
  } catch (error) {
    world.busy = false;
    ui.showToast(error?.message || '行星数据读取失败');
    return false;
  }

  const fromPos = camera.position.clone();
  const fromTarget = controls.target.clone();
  world.savedUniverse = { position: fromPos.clone(), target: fromTarget.clone() };

  world.universeView.setHover(galaxyId);
  ui.setLabelHover(galaxyId);

  const galaxyPos = entry.group.position.clone();
  const direction = fromPos.clone().sub(galaxyPos);
  if (direction.lengthSq() < 0.001) direction.set(0.3, 0.5, 1);
  direction.normalize();
  const endDistance = Math.max(entry.pickRadius * 2.4, 20);
  const endPos = galaxyPos.clone().addScaledVector(direction, endDistance);

  let black = false;
  try {
    await flyCamera(fromPos, fromTarget, endPos, galaxyPos, FLIGHT_DURATION);
    await ui.fadeToBlack();
    black = true;
    activateInterior(galaxyId);
    black = false;
    await nextFrame();
    await nextFrame();
    await ui.fadeFromBlack();
    if (options.focusPlanetId) focusPlanet(options.focusPlanetId, { toast: true });
    return true;
  } catch (error) {
    if (black) await ui.fadeFromBlack();
    ui.showToast(error?.message || '进入星系失败');
    return false;
  } finally {
    world.busy = false;
  }
}

async function switchInterior(galaxyId, options = {}) {
  if (world.busy) return false;
  world.busy = true;
  let black = false;
  try {
    await ensurePlanets(galaxyId);
    if (ui.modalOpen) {
      ui.closeModal();
      handleModalClose();
    }
    await ui.fadeToBlack();
    black = true;
    activateInterior(galaxyId);
    black = false;
    await nextFrame();
    await nextFrame();
    await ui.fadeFromBlack();
    if (options.focusPlanetId) focusPlanet(options.focusPlanetId, { toast: true });
    return true;
  } catch (error) {
    if (black) await ui.fadeFromBlack();
    ui.showToast(error?.message || '切换星系失败');
    return false;
  } finally {
    world.busy = false;
  }
}

function activateInterior(galaxyId) {
  const galaxy = world.galaxyById.get(galaxyId);
  if (!galaxy) throw new Error('未找到该星系');

  if (world.interiorView) {
    world.interiorView.dispose();
    world.interiorView = null;
  }

  const interior = new InteriorView({
    galaxy,
    planets: world.planetIndex.get(galaxyId) || [],
    compact,
    pixelRatio: renderer.getPixelRatio(),
    aspect: window.innerWidth / window.innerHeight
  });

  world.interiorView = interior;
  world.interiorGalaxy = galaxy;
  world.mode = 'interior';
  world.focusPlanetId = null;
  world.modalPlanetId = null;
  world.hoverId = null;
  labelHoverId = null;
  activeView = interior;

  const home = interior.homeDistance;
  controls.setLimits({
    minDistance: 2.2,
    maxDistance: Math.max(120, home * 2.4),
    minPhi: 0.14,
    maxPhi: Math.PI - 0.14
  });

  const theta = 0.55;
  const phi = 1.16;
  camera.position.set(
    Math.sin(phi) * Math.sin(theta) * home,
    Math.cos(phi) * home,
    Math.sin(phi) * Math.cos(theta) * home
  );
  controls.setView(camera.position, new THREE.Vector3(0, 0, 0));

  ui.setModeInterior(galaxy);
  bindInteriorLabels();
  ui.setLabelHover(null);
  ui.setLabelActive(null);
}

async function leaveGalaxy() {
  if (world.busy || world.mode !== 'interior') return;
  if (ui.modalOpen) {
    ui.closeModal();
    handleModalClose();
  }

  world.busy = true;
  let black = false;
  try {
    await ui.fadeToBlack();
    black = true;

    if (world.interiorView) {
      world.interiorView.dispose();
      world.interiorView = null;
    }
    world.interiorGalaxy = null;
    world.focusPlanetId = null;
    world.modalPlanetId = null;
    world.hoverId = null;
    labelHoverId = null;
    world.mode = 'universe';
    activeView = world.universeView;

    controls.setLimits({
      minDistance: 80,
      maxDistance: 1000,
      minPhi: 0.12,
      maxPhi: Math.PI - 0.12
    });
    const saved = world.savedUniverse;
    const position = saved ? saved.position.clone() : HOME_POSITION.clone();
    const target = saved ? saved.target.clone() : HOME_TARGET.clone();
    controls.setView(position, target);

    ui.setModeUniverse();
    bindUniverseLabels();
    ui.setLabelHover(null);
    ui.setLabelActive(null);
    black = false;

    await nextFrame();
    await nextFrame();
    await ui.fadeFromBlack();
  } catch (error) {
    if (black) await ui.fadeFromBlack();
    ui.showToast('返回星图时出现问题，请刷新页面。');
  } finally {
    world.busy = false;
  }
}

function resetInteriorView(showToast = false) {
  if (!world.interiorView) return;
  world.focusPlanetId = null;
  world.interiorView.setHover(null);
  ui.setLabelActive(null);
  controls.damping = 5.2;
  controls.target.set(0, 0, 0);
  const home = world.interiorView.homeDistance;
  if (controls.radius < home) controls.radius = home;
  if (showToast && world.interiorGalaxy) {
    ui.showToast(`${world.interiorGalaxy.name} · 星系全景`);
  }
}

// -------------------------------------------------------------
// 行星聚焦与档案
// -------------------------------------------------------------
function focusPlanet(planetId, { toast = false } = {}) {
  const view = world.interiorView;
  const entry = view?.find(planetId);
  if (!entry) return;

  world.focusPlanetId = planetId;
  ui.setLabelActive(planetId);
  view.setHover(null);
  controls.damping = 3.2;

  const pos = view.getPlanetPosition(planetId, tmpVec);
  controls.target.copy(pos);
  controls.radius = clamp(
    view.planetFocusDistance(entry.planet),
    controls.minDistance,
    controls.maxDistance
  );

  if (toast) {
    ui.showToast(`${entry.planet.name} · ${world.interiorGalaxy.name}`);
  }
}

async function openPlanet(planet) {
  if (!planet || ui.modalOpen || world.mode !== 'interior') return;
  world.modalPlanetId = planet.id;
  focusPlanet(planet.id);
  ui.openModal(planet, { galaxyName: world.interiorGalaxy.name });

  try {
    const messages = await api.listMessages(planet.id);
    if (world.modalPlanetId === planet.id && ui.modalOpen) {
      ui.setComments(messages);
    }
  } catch (error) {
    if (world.modalPlanetId === planet.id && ui.modalOpen) {
      ui.setCommentsError(error?.message || '读取留言失败');
    }
  }
}

function handleModalClose() {
  world.modalPlanetId = null;
  world.focusPlanetId = null;
  ui.setLabelActive(null);
  if (world.mode !== 'interior' || !world.interiorView) return;
  world.interiorView.setHover(null);
  controls.damping = 5.2;
  controls.target.set(0, 0, 0);
  const home = world.interiorView.homeDistance;
  if (controls.radius < home) controls.radius = home;
}

// -------------------------------------------------------------
// 搜索（无下拉列表）
// -------------------------------------------------------------
async function handleSearch(raw) {
  const query = raw.trim();
  if (!query) return false;
  if (world.busy || world.flight) {
    ui.showToast('镜头正在移动，请稍候…');
    return false;
  }

  await world.planetsReady.catch(() => {});
  if (!world.galaxies.length) return false;

  const lower = query.toLowerCase().replace(/\s+/g, '');
  let best = null;

  const consider = (name, catalog, payload, order) => {
    const n = (name || '').toLowerCase().replace(/\s+/g, '');
    const c = (catalog || '').toLowerCase().replace(/\s+/g, '');
    if (!n && !c) return;
    let score = -1;
    if (n === lower || (c && c === lower)) score = 0;
    else if (n.startsWith(lower) || (c && c.startsWith(lower))) score = 1;
    else if (n.includes(lower) || (c && c.includes(lower))) score = 2;
    if (score < 0) return;
    if (!best || score < best.score || (score === best.score && order < best.order)) {
      best = { score, order, ...payload };
    }
  };

  world.galaxies.forEach((galaxy, gi) => {
    consider(galaxy.name, galaxy.catalog, { type: 'galaxy', galaxy }, gi * 100);
    const planets = world.planetIndex.get(galaxy.id) || [];
    planets.forEach((planet, pi) => {
      consider(
        planet.name,
        '',
        { type: 'planet', planet, galaxy },
        gi * 100 + 50 + pi
      );
    });
  });

  if (!best) {
    ui.showToast(`未找到「${query}」，试试星系名或行星名`);
    return false;
  }

  if (best.type === 'galaxy') {
    const galaxy = best.galaxy;
    if (world.mode === 'universe') {
      return enterGalaxy(galaxy.id);
    }
    if (world.interiorGalaxy?.id === galaxy.id) {
      resetInteriorView(true);
      return true;
    }
    return switchInterior(galaxy.id);
  }

  const { planet, galaxy } = best;
  if (world.mode === 'universe') {
    return enterGalaxy(galaxy.id, { focusPlanetId: planet.id });
  }
  if (world.interiorGalaxy?.id === galaxy.id) {
    focusPlanet(planet.id, { toast: true });
    return true;
  }
  return switchInterior(galaxy.id, { focusPlanetId: planet.id });
}

// -------------------------------------------------------------
// 标签绑定
// -------------------------------------------------------------
function bindUniverseLabels() {
  labelHoverId = null;
  ui.setLabelActive(null);
  ui.setLabelsVisible(true);
  ui.setLabels(world.universeView.labels, {
    onSelect: (id) => {
      if (world.mode !== 'universe' || world.busy) return;
      enterGalaxy(id);
    },
    onHover: (id) => {
      labelHoverId = id;
      applyHover(id);
    }
  });
}

function bindInteriorLabels() {
  labelHoverId = null;
  ui.setLabelActive(null);
  ui.setLabelsVisible(true);
  const view = world.interiorView;
  ui.setLabels(view.labels, {
    onSelect: (id) => {
      if (world.mode !== 'interior' || world.busy) return;
      const planet = view.getPlanet(id);
      if (planet) openPlanet(planet);
    },
    onHover: (id) => {
      labelHoverId = id;
      applyHover(id);
    }
  });
}

// -------------------------------------------------------------
// 行星数据
// -------------------------------------------------------------
async function loadAllPlanets() {
  await Promise.all(
    world.galaxies.map(async (galaxy) => {
      if (world.planetIndex.has(galaxy.id)) return;
      try {
        const planets = await api.listPlanets(galaxy.id);
        world.planetIndex.set(galaxy.id, planets);
      } catch (error) {
        console.warn(`行星数据读取失败：${galaxy.name}`, error);
      }
    })
  );
}

async function ensurePlanets(galaxyId) {
  if (world.planetIndex.has(galaxyId)) return world.planetIndex.get(galaxyId);
  const planets = await api.listPlanets(galaxyId);
  world.planetIndex.set(galaxyId, planets);
  return planets;
}

// -------------------------------------------------------------
// 其他
// -------------------------------------------------------------
function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function onResize() {
  if (!renderer || !camera) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  const pixelRatio = renderer.getPixelRatio();
  post.setSize(width, height, pixelRatio);
  world.universeView?.setPixelRatio(pixelRatio);
  world.interiorView?.setPixelRatio(pixelRatio);
}
