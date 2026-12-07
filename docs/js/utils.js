// =============================================================
// 通用工具函数
// =============================================================

// 可复现的伪随机数生成器：同一星系/行星每次刷新外观一致
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Box-Muller 高斯分布，用于星系盘的自然散布
export function gaussian(rand) {
  let u = 0;
  let v = 0;
  while (u === 0) u = rand();
  while (v === 0) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export const lerp = (a, b, t) => a + (b - a) * t;

export const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

// 留言时间格式化（按浏览器本地时区显示）
export function formatDateTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
}

// 行星类型中文名
export const KIND_LABELS = {
  gas: '气态巨行星',
  ice: '冰质行星',
  ocean: '海洋行星',
  rocky: '岩质行星',
  lava: '熔岩行星',
  desert: '沙漠行星'
};

export function kindLabel(kind) {
  return KIND_LABELS[kind] || '未知类型';
}

// 判断是否为低性能 / 触屏设备，用于控制点云密度
export function isCompactDevice() {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  return window.innerWidth < 820 || (coarse && window.innerWidth < 1180);
}
