// =============================================================
// 轻量轨道相机控制
// 鼠标拖拽旋转、滚轮缩放；触屏单指旋转、双指缩放
// 内置阻尼，运动刻意保持缓慢克制
// =============================================================
import * as THREE from '../vendor/three.module.js';
import { clamp } from './utils.js';

export class OrbitCam {
  constructor(camera, domElement, options = {}) {
    this.camera = camera;
    this.dom = domElement;

    // 期望值（由交互直接修改）与当前值（带阻尼追踪）
    this.target = new THREE.Vector3(0, 0, 0);
    this._target = new THREE.Vector3(0, 0, 0);
    this.radius = options.radius ?? 340;
    this._radius = this.radius;
    this.theta = 0;
    this._theta = 0;
    this.phi = 1.25;
    this._phi = 1.25;

    this.minDistance = options.minDistance ?? 20;
    this.maxDistance = options.maxDistance ?? 900;
    this.minPhi = options.minPhi ?? 0.16;
    this.maxPhi = options.maxPhi ?? Math.PI - 0.16;
    this.rotateSpeed = options.rotateSpeed ?? 0.0042;
    this.zoomSpeed = options.zoomSpeed ?? 0.0012;
    this.damping = options.damping ?? 8.5;
    this.enabled = true;

    this._pointers = new Map();
    this._lastX = 0;
    this._lastY = 0;
    this._pinchDistance = 0;

    this._onPointerDown = this.onPointerDown.bind(this);
    this._onPointerMove = this.onPointerMove.bind(this);
    this._onPointerUp = this.onPointerUp.bind(this);
    this._onWheel = this.onWheel.bind(this);
    this._onContextMenu = (e) => e.preventDefault();

    this.dom.addEventListener('pointerdown', this._onPointerDown);
    this.dom.addEventListener('pointermove', this._onPointerMove);
    this.dom.addEventListener('pointerup', this._onPointerUp);
    this.dom.addEventListener('pointercancel', this._onPointerUp);
    this.dom.addEventListener('wheel', this._onWheel, { passive: false });
    this.dom.addEventListener('contextmenu', this._onContextMenu);

    this.apply();
  }

  get distance() {
    return this._radius;
  }

  setLimits({ minDistance, maxDistance, minPhi, maxPhi } = {}) {
    if (Number.isFinite(minDistance)) this.minDistance = minDistance;
    if (Number.isFinite(maxDistance)) this.maxDistance = maxDistance;
    if (Number.isFinite(minPhi)) this.minPhi = minPhi;
    if (Number.isFinite(maxPhi)) this.maxPhi = maxPhi;
    this.radius = clamp(this.radius, this.minDistance, this.maxDistance);
    this._radius = clamp(this._radius, this.minDistance, this.maxDistance);
    this.phi = clamp(this.phi, this.minPhi, this.maxPhi);
    this._phi = clamp(this._phi, this.minPhi, this.maxPhi);
  }

  // 直接从相机位置与观察目标同步，用于转场结束与场景切换
  setView(position, target) {
    const offset = position.clone().sub(target);
    const distance = Math.max(offset.length(), 0.001);
    this.target.copy(target);
    this._target.copy(target);
    this.radius = clamp(distance, this.minDistance, this.maxDistance);
    this._radius = this.radius;
    this.phi = clamp(Math.acos(clamp(offset.y / distance, -1, 1)), this.minPhi, this.maxPhi);
    this._phi = this.phi;
    this.theta = Math.atan2(offset.x, offset.z);
    this._theta = this.theta;
    this.apply();
  }

  update(dt) {
    const k = 1 - Math.exp(-this.damping * dt);
    this._theta += (this.theta - this._theta) * k;
    this._phi += (this.phi - this._phi) * k;
    this._radius += (this.radius - this._radius) * k;
    this._target.lerp(this.target, k);
    this.apply();
  }

  apply() {
    const sinPhi = Math.sin(this._phi);
    this.camera.position.set(
      this._target.x + this._radius * sinPhi * Math.sin(this._theta),
      this._target.y + this._radius * Math.cos(this._phi),
      this._target.z + this._radius * sinPhi * Math.cos(this._theta)
    );
    this.camera.lookAt(this._target);
  }

  onPointerDown(event) {
    if (!this.enabled) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    this._pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    try {
      this.dom.setPointerCapture(event.pointerId);
    } catch {
      /* 某些浏览器对触摸指针不支持捕获 */
    }

    if (this._pointers.size === 1) {
      this._lastX = event.clientX;
      this._lastY = event.clientY;
      this.dom.classList.add('is-grabbing');
    } else if (this._pointers.size === 2) {
      this._pinchDistance = this.getPinchDistance();
    }
  }

  onPointerMove(event) {
    if (!this._pointers.has(event.pointerId)) return;
    this._pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (!this.enabled) return;

    if (this._pointers.size === 1) {
      const dx = event.clientX - this._lastX;
      const dy = event.clientY - this._lastY;
      this._lastX = event.clientX;
      this._lastY = event.clientY;

      this.theta -= dx * this.rotateSpeed;
      this.phi = clamp(this.phi - dy * this.rotateSpeed * 0.85, this.minPhi, this.maxPhi);
    } else if (this._pointers.size === 2) {
      const dist = this.getPinchDistance();
      if (this._pinchDistance > 0 && dist > 0) {
        const factor = this._pinchDistance / dist;
        const next = clamp(this.radius * factor, this.minDistance, this.maxDistance);
        this.radius = next;
        this._radius = next;
      }
      this._pinchDistance = dist;
    }
  }

  onPointerUp(event) {
    this._pointers.delete(event.pointerId);
    if (this._pointers.size === 0) {
      this.dom.classList.remove('is-grabbing');
      this._pinchDistance = 0;
    } else if (this._pointers.size === 1) {
      const remaining = [...this._pointers.values()][0];
      this._lastX = remaining.x;
      this._lastY = remaining.y;
      this._pinchDistance = 0;
    }
  }

  onWheel(event) {
    if (!this.enabled) return;
    event.preventDefault();
    const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
    this.radius = clamp(
      this.radius * Math.exp(delta * this.zoomSpeed),
      this.minDistance,
      this.maxDistance
    );
  }

  getPinchDistance() {
    const points = [...this._pointers.values()];
    if (points.length < 2) return 0;
    return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
  }

  dispose() {
    this.dom.removeEventListener('pointerdown', this._onPointerDown);
    this.dom.removeEventListener('pointermove', this._onPointerMove);
    this.dom.removeEventListener('pointerup', this._onPointerUp);
    this.dom.removeEventListener('pointercancel', this._onPointerUp);
    this.dom.removeEventListener('wheel', this._onWheel);
    this.dom.removeEventListener('contextmenu', this._onContextMenu);
  }
}
