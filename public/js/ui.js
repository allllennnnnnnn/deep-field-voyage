// =============================================================
// 界面控制：加载、搜索、转场、行星档案、留言、浮动标签
// 所有文本一律使用 textContent 写入，避免 XSS
// =============================================================
import { formatDateTime, kindLabel } from './utils.js';

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, REDUCED_MOTION ? 0 : ms));
}

function el(id) {
  const node = document.getElementById(id);
  if (!node) throw new Error(`缺少界面元素 #${id}`);
  return node;
}

// -------------------------------------------------------------
// 浮动标签层：把三维坐标投影到屏幕，并做简单的重叠避让
// -------------------------------------------------------------
class LabelLayer {
  constructor(root, items, handlers = {}) {
    this.root = root;
    this.items = [];
    this.onSelect = handlers.onSelect || null;
    this.onHover = handlers.onHover || null;
    this.hoverId = null;
    this.activeId = null;
    this._placed = [];
    this._ndc = { x: 0, y: 0, z: 0 };
    this._forward = { x: 0, y: 0, z: -1 };
    this._lastWidth = 0;

    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'label is-hidden';
      btn.tabIndex = -1;
      btn.textContent = item.name;
      btn.addEventListener('pointerenter', () => {
        this.setHover(item.id);
        this.onHover?.(item.id);
      });
      btn.addEventListener('pointerleave', () => {
        this.setHover(null);
        this.onHover?.(null);
      });
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        this.onSelect?.(item.id);
      });
      btn.addEventListener('pointerdown', (event) => event.stopPropagation());
      this.root.appendChild(btn);
      this.items.push({ ...item, el: btn, width: 0, height: 0 });
    }
    this.measure();
  }

  measure() {
    for (const item of this.items) {
      item.width = item.el.offsetWidth || item.name.length * 13 + 26;
      item.height = item.el.offsetHeight || 22;
    }
    this._lastWidth = window.innerWidth;
  }

  setHover(id) {
    this.hoverId = id || null;
    this._applyActive();
  }

  setActive(id) {
    this.activeId = id || null;
    this._applyActive();
  }

  _applyActive() {
    for (const item of this.items) {
      const active = item.id === this.hoverId || item.id === this.activeId;
      item.el.classList.toggle('is-active', active);
    }
  }

  update(camera, width, height) {
    if (!this.items.length) return;
    if (Math.abs(width - this._lastWidth) > 40) this.measure();
    camera.updateMatrixWorld();

    const e = camera.matrixWorld.elements;
    this._forward.x = -e[8];
    this._forward.y = -e[9];
    this._forward.z = -e[10];

    const camX = camera.position.x;
    const camY = camera.position.y;
    const camZ = camera.position.z;
    const items = this.items;

    for (const item of items) {
      const p = item.position;
      const dx = p.x - camX;
      const dy = p.y - camY;
      const dz = p.z - camZ;
      const front =
        dx * this._forward.x + dy * this._forward.y + dz * this._forward.z > 0;

      const ndc = this._ndc;
      const vx = p.x;
      const vy = p.y;
      const vz = p.z;
      const m = camera.projectionMatrix.elements;
      const mv = camera.matrixWorldInverse.elements;
      const cx = mv[0] * vx + mv[4] * vy + mv[8] * vz + mv[12];
      const cy = mv[1] * vx + mv[5] * vy + mv[9] * vz + mv[13];
      const cz = mv[2] * vx + mv[6] * vy + mv[10] * vz + mv[14];
      const cw = mv[3] * vx + mv[7] * vy + mv[11] * vz + mv[15];
      const clipX = m[0] * cx + m[4] * cy + m[8] * cz + m[12] * cw;
      const clipY = m[1] * cx + m[5] * cy + m[9] * cz + m[13] * cw;
      const clipW = m[3] * cx + m[7] * cy + m[11] * cz + m[15] * cw;

      const inFront = front && clipW > 0.001;
      ndc.x = inFront ? clipX / clipW : 0;
      ndc.y = inFront ? clipY / clipW : 0;

      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const screenScale = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
      const radiusPx = ((item.radius || 0) / Math.max(distance, 0.01)) * screenScale;
      const lift = Math.min(radiusPx + 15, height * 0.38);

      const x = (ndc.x * 0.5 + 0.5) * width;
      const y = (-ndc.y * 0.5 + 0.5) * height - lift;
      const onScreen = inFront && x > 0 && x < width && y > 0 && y < height;

      item._x = x;
      item._y = y;
      item._depth = dx * dx + dy * dy + dz * dz;
      item._onScreen = onScreen;
    }

    // 悬停与选中优先显示，其余按由近及远排布并避让重叠
    const ordered = items
      .filter((item) => item._onScreen)
      .sort((a, b) => {
        const pa = a.id === this.hoverId ? 2 : a.id === this.activeId ? 1 : 0;
        const pb = b.id === this.hoverId ? 2 : b.id === this.activeId ? 1 : 0;
        if (pa !== pb) return pb - pa;
        return a._depth - b._depth;
      });

    const placed = this._placed;
    placed.length = 0;

    for (const item of items) {
      if (!item._onScreen) {
        item.el.classList.add('is-hidden');
      }
    }

    for (const item of ordered) {
      const w = item.width;
      const h = item.height;
      // 靠近屏幕两侧的标签向内收，避免文字被裁掉
      const cx = Math.min(Math.max(item._x, w / 2 + 8), width - w / 2 - 8);
      const left = cx - w / 2 - 6;
      const right = cx + w / 2 + 6;
      const top = item._y - h - 6;
      const bottom = item._y + 2;

      const priority = item.id === this.hoverId || item.id === this.activeId;
      let overlapped = false;
      for (const r of placed) {
        if (left < r.right && right > r.left && top < r.bottom && bottom > r.top) {
          overlapped = true;
          break;
        }
      }

      if (overlapped && !priority) {
        item.el.classList.add('is-hidden');
        continue;
      }

      placed.push({ left, right, top, bottom });
      item.el.classList.remove('is-hidden');
      item.el.style.transform =
        `translate3d(${cx.toFixed(1)}px, ${item._y.toFixed(1)}px, 0) ` +
        'translate(-50%, -100%)';
    }
  }

  destroy() {
    for (const item of this.items) item.el.remove();
    this.items.length = 0;
  }
}

// -------------------------------------------------------------
// UI 主类
// -------------------------------------------------------------
export class UI {
  constructor({ onSearch, onModalClose, onBack } = {}) {
    this.onSearch = onSearch;
    this.onModalClose = onModalClose;
    this.onBack = onBack;
    this.onCommentSubmit = null;
    this.labels = null;
    this._submitting = false;
    this._toastTimer = 0;
    this._currentPlanet = null;
    this._lastFocus = null;

    this.el = {
      searchForm: el('search-form'),
      searchInput: el('search-input'),
      labelsRoot: el('labels'),
      viewCaption: el('view-caption'),
      viewTitle: el('view-title'),
      viewSubtitle: el('view-subtitle'),
      hint: el('hint'),
      back: el('btn-back'),
      modal: el('modal-layer'),
      modalClose: el('modal-close'),
      modalBackdrop: document.querySelector('.modal-backdrop'),
      panel: document.querySelector('.panel'),
      planetName: el('planet-name'),
      planetMeta: el('planet-meta'),
      planetDesc: el('planet-desc'),
      commentCount: el('comment-count'),
      commentList: el('comment-list'),
      commentForm: el('comment-form'),
      commentInput: el('comment-input'),
      commentStatus: el('comment-status'),
      commentSubmit: el('comment-submit'),
      toast: el('toast'),
      fader: el('fader'),
      loading: el('loading'),
      loadingInner: document.querySelector('.loading-inner')
    };

    this._bind();
  }

  _bind() {
    this.el.searchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const query = this.el.searchInput.value.trim();
      if (!query) {
        this.el.searchInput.focus();
        return;
      }
      const result = this.onSearch?.(query);
      Promise.resolve(result).then((ok) => {
        if (ok) this.el.searchInput.blur();
      });
    });

    this.el.back.addEventListener('click', () => this.onBack?.());

    this.el.modalClose.addEventListener('click', () => this._requestClose());
    this.el.modalBackdrop?.addEventListener('click', () => this._requestClose());

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (!this.el.modal.hidden) {
        this._requestClose();
      } else if (document.activeElement === this.el.searchInput) {
        this.el.searchInput.blur();
      }
    });

    this.el.commentForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this._submitComment();
    });
  }

  _requestClose() {
    if (this.el.modal.hidden) return;
    this.closeModal();
    this.onModalClose?.();
  }

  // ---------------- 加载 ----------------
  finishLoading() {
    this.el.loading.classList.add('is-done');
    setTimeout(() => {
      this.el.loading.hidden = true;
    }, 1000);
  }

  showLoadingError(message) {
    const box = document.createElement('div');
    box.className = 'loading-error';
    const title = document.createElement('strong');
    title.textContent = '未能读取星图数据';
    const text = document.createElement('span');
    text.textContent = `${message || '网络异常'}。请确认后端已启动（npm start），然后刷新页面重试。`;
    box.append(title, text);
    this.el.loadingInner.replaceChildren(box);
  }

  // ---------------- 转场 ----------------
  async fadeToBlack() {
    this.el.fader.classList.add('is-black');
    await delay(580);
  }

  async fadeFromBlack() {
    this.el.fader.classList.remove('is-black');
    await delay(580);
  }

  // ---------------- 提示 ----------------
  showToast(text) {
    const toast = this.el.toast;
    toast.textContent = text;
    toast.classList.add('is-visible');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2600);
  }

  // ---------------- 场景模式 ----------------
  setModeUniverse() {
    this.el.viewCaption.hidden = true;
    this.el.back.hidden = true;
    this.el.hint.hidden = false;
    this.el.hint.textContent = '拖拽旋转 · 滚轮缩放 · 点击星系进入';
  }

  setModeInterior(galaxy) {
    this.el.viewTitle.textContent = galaxy.name;
    const parts = [galaxy.catalog, galaxy.type];
    if (galaxy.starName && galaxy.starName !== '参考恒星') {
      parts.push(`中心恒星 ${galaxy.starName}`);
    }
    this.el.viewSubtitle.textContent = parts.filter(Boolean).join(' · ');
    this.el.viewCaption.hidden = false;
    this.el.back.hidden = false;
    this.el.hint.hidden = false;
    this.el.hint.textContent = '拖拽旋转 · 滚轮缩放 · 点击行星查看档案';
  }

  // ---------------- 浮动标签 ----------------
  setLabels(items, handlers) {
    if (this.labels) this.labels.destroy();
    this.labels = new LabelLayer(this.el.labelsRoot, items, handlers);
  }

  setLabelHover(id) {
    this.labels?.setHover(id);
  }

  setLabelActive(id) {
    this.labels?.setActive(id);
  }

  setLabelsVisible(visible) {
    this.el.labelsRoot.hidden = !visible;
  }

  updateLabels(camera, width, height) {
    if (!this.labels) return;
    this.labels.update(camera, width, height);
  }

  // ---------------- 行星档案 ----------------
  openModal(planet, { galaxyName = '' } = {}) {
    this._lastFocus = document.activeElement;
    this._currentPlanet = planet;
    this.el.planetName.textContent = planet.name;

    const parts = [];
    if (galaxyName) parts.push(galaxyName);
    parts.push(kindLabel(planet.kind));
    if (planet.ring) parts.push('具环');
    this.el.planetMeta.textContent = parts.join(' · ');
    this.el.planetDesc.textContent = planet.description || '暂无档案。';

    this.el.commentList.replaceChildren();
    this.el.commentCount.textContent = '';
    this.setCommentsLoading();
    this.el.commentInput.value = '';
    this.setCommentStatus('');
    this.setCommentSubmitting(false);
    this.el.commentList.scrollTop = 0;
    this.el.panel.scrollTop = 0;

    this.el.modal.hidden = false;
    this.el.modalClose.focus({ preventScroll: true });
  }

  closeModal() {
    if (this.el.modal.hidden) return;
    this.el.modal.hidden = true;
    this._currentPlanet = null;
    this.el.commentInput.blur();
    if (this._lastFocus && typeof this._lastFocus.focus === 'function') {
      try {
        this._lastFocus.focus({ preventScroll: true });
      } catch {
        /* 忽略无法恢复焦点的情况 */
      }
    }
    this._lastFocus = null;
  }

  get modalOpen() {
    return !this.el.modal.hidden;
  }

  // ---------------- 留言 ----------------
  setCommentsLoading() {
    this._note('正在读取观测记录…');
  }

  setCommentsError(message) {
    const note = this._note(message || '读取留言失败，请稍后再试。');
    note.classList.add('is-error');
    this.el.commentCount.textContent = '';
  }

  setComments(messages) {
    const list = this.el.commentList;
    list.replaceChildren();
    if (!messages || !messages.length) {
      this._note('还没有观测记录，成为第一位留言的观测者。');
      this.el.commentCount.textContent = '0 条';
      return;
    }
    for (const message of messages) {
      list.appendChild(this._commentNode(message));
    }
    this.el.commentCount.textContent = `${messages.length} 条`;
    list.scrollTop = 0;
  }

  appendComment(message) {
    const list = this.el.commentList;
    const note = list.querySelector('.comments-note');
    if (note) note.remove();
    list.prepend(this._commentNode(message));
    const count = list.querySelectorAll('.comment').length;
    this.el.commentCount.textContent = `${count} 条`;
    list.scrollTop = 0;
  }

  _commentNode(message) {
    const li = document.createElement('li');
    li.className = 'comment';
    const text = document.createElement('p');
    text.className = 'comment-text';
    text.textContent = message.content;
    const meta = document.createElement('div');
    meta.className = 'comment-meta';
    const who = document.createElement('span');
    who.textContent = '观测者';
    const time = document.createElement('time');
    time.textContent = formatDateTime(message.created_at);
    if (message.created_at) time.dateTime = message.created_at;
    meta.append(who, time);
    li.append(text, meta);
    return li;
  }

  _note(text) {
    const note = document.createElement('li');
    note.className = 'comments-note';
    note.textContent = text;
    this.el.commentList.replaceChildren(note);
    return note;
  }

  setCommentStatus(text, kind = '') {
    this.el.commentStatus.textContent = text;
    this.el.commentStatus.classList.toggle('is-error', kind === 'error');
    this.el.commentStatus.classList.toggle('is-ok', kind === 'ok');
  }

  setCommentSubmitting(submitting) {
    this._submitting = submitting;
    this.el.commentSubmit.disabled = submitting;
    this.el.commentSubmit.textContent = submitting ? '提交中…' : '提交留言';
  }

  async _submitComment() {
    if (this._submitting || !this._currentPlanet || !this.onCommentSubmit) return;
    const content = this.el.commentInput.value.trim();
    if (!content) {
      this.setCommentStatus('请先写下一点内容。', 'error');
      this.el.commentInput.focus();
      return;
    }

    this.setCommentSubmitting(true);
    this.setCommentStatus('正在提交…');
    try {
      const message = await this.onCommentSubmit(content, this._currentPlanet);
      this.appendComment(message);
      this.el.commentInput.value = '';
      this.setCommentStatus('已记录，谢谢你留下观测。', 'ok');
    } catch (error) {
      this.setCommentStatus(error?.message || '提交失败，请稍后再试。', 'error');
    } finally {
      this.setCommentSubmitting(false);
    }
  }
}
