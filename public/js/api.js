// =============================================================
// 后端接口封装
// 所有星系、行星、留言均来自服务端 SQLite 数据库
// =============================================================

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(path, options);
  } catch {
    throw new Error('无法连接后端服务');
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = data && data.error ? data.error : `请求失败（${res.status}）`;
    throw new Error(message);
  }
  return data;
}

export const api = {
  // 获取全部星系列表
  listGalaxies() {
    return request('/api/galaxies');
  },

  // 获取星系详情（含行星）
  getGalaxy(id) {
    return request(`/api/galaxies/${id}`);
  },

  // 获取星系下属行星
  listPlanets(galaxyId) {
    return request(`/api/galaxies/${galaxyId}/planets`);
  },

  // 查询指定行星的全部留言
  listMessages(planetId) {
    return request(`/api/planets/${planetId}/messages`);
  },

  // 新增留言
  postMessage(planetId, content) {
    return request(`/api/planets/${planetId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content })
    });
  }
};
