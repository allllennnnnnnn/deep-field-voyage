// =============================================================
// 静态数据访问层
// 星系、行星来自 data/catalog.json；留言保存在浏览器 localStorage
// =============================================================

const MESSAGE_PREFIX = 'deepfield.messages.';
const MESSAGE_LIMIT = 200;

let catalogPromise = null;

function loadCatalog() {
  if (!catalogPromise) {
    catalogPromise = fetch('data/catalog.json')
      .then(async (res) => {
        if (!res.ok) throw new Error(`星图数据读取失败（${res.status}）`);
        return res.json();
      })
      .catch((error) => {
        catalogPromise = null;
        throw error;
      });
  }
  return catalogPromise;
}

function readMessages(planetId) {
  try {
    const raw = localStorage.getItem(MESSAGE_PREFIX + planetId);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export const api = {
  // 获取全部星系列表
  async listGalaxies() {
    return (await loadCatalog()).galaxies;
  },

  // 获取星系下属行星
  async listPlanets(galaxyId) {
    return (await loadCatalog()).planets.filter((planet) => planet.galaxyId === galaxyId);
  },

  // 查询指定行星的全部留言（最新在前）
  listMessages(planetId) {
    return readMessages(planetId).slice().reverse();
  },

  // 新增留言（仅写入当前浏览器）
  postMessage(planetId, content) {
    const text = String(content ?? '').trim();
    if (!text) throw new Error('留言内容不能为空');
    if (Array.from(text).length > 300) throw new Error('留言最多 300 字');

    const list = readMessages(planetId);
    const message = {
      id: (list[list.length - 1]?.id || 0) + 1,
      planet_id: planetId,
      content: text,
      created_at: new Date().toISOString()
    };
    list.push(message);
    try {
      localStorage.setItem(MESSAGE_PREFIX + planetId, JSON.stringify(list.slice(-MESSAGE_LIMIT)));
    } catch {
      throw new Error('浏览器存储不可用，留言未保存');
    }
    return message;
  }
};
