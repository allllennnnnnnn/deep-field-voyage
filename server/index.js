// =============================================================
// 深空星系漫游 · Express 服务入口
// 同时提供 REST API 与前端静态页面（单端口启动，局域网设备可直接访问）
// =============================================================
const express = require('express');
const os = require('os');
const path = require('path');
const { db, dbPath } = require('./db');
const { seedDatabase } = require('./seed');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

// 首次启动且数据库为空时，自动写入种子数据
const galaxyCount = db.prepare('SELECT COUNT(*) AS n FROM galaxies').get().n;
if (galaxyCount === 0) {
  const { galaxyCount: g, planetCount: p } = seedDatabase(db);
  console.log(`首次启动：已写入 ${g} 个星系、${p} 颗行星`);
}

app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));

// -------------------------------------------------------------
// 数据序列化：把数据库行转换为前端易用的结构
// -------------------------------------------------------------
function serializeGalaxy(row) {
  let visual = {};
  try {
    visual = JSON.parse(row.visual_json);
  } catch {
    visual = {};
  }
  return {
    id: row.id,
    name: row.name,
    catalog: row.catalog,
    type: row.type,
    description: row.description,
    starName: row.star_name,
    position: [row.pos_x, row.pos_y, row.pos_z],
    visual
  };
}

function serializePlanet(row) {
  return {
    id: row.id,
    galaxyId: row.galaxy_id,
    name: row.name,
    kind: row.kind,
    description: row.description,
    colorA: row.color_a,
    colorB: row.color_b,
    size: row.size,
    orbit: row.orbit,
    ring: Boolean(row.ring)
  };
}

const galaxyListStmt = db.prepare('SELECT * FROM galaxies ORDER BY id ASC');
const galaxyStmt = db.prepare('SELECT * FROM galaxies WHERE id = ?');
const planetsOfGalaxyStmt = db.prepare('SELECT * FROM planets WHERE galaxy_id = ? ORDER BY orbit ASC, id ASC');
const planetStmt = db.prepare('SELECT * FROM planets WHERE id = ?');
const messagesStmt = db.prepare(
  'SELECT id, planet_id, content, created_at FROM messages WHERE planet_id = ? ORDER BY id DESC LIMIT 200'
);
const insertMessageStmt = db.prepare('INSERT INTO messages (planet_id, content) VALUES (?, ?)');
const messageByIdStmt = db.prepare('SELECT id, planet_id, content, created_at FROM messages WHERE id = ?');

function toId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// -------------------------------------------------------------
// 简单限流：同一 IP 每分钟最多提交 10 条留言，防止刷屏
// -------------------------------------------------------------
const messageTimes = new Map();
function allowMessage(ip) {
  const now = Date.now();
  const recent = (messageTimes.get(ip) || []).filter((t) => now - t < 60_000);
  if (recent.length >= 10) return false;
  recent.push(now);
  messageTimes.set(ip, recent);
  if (messageTimes.size > 5000) messageTimes.clear();
  return true;
}

// -------------------------------------------------------------
// API：星系
// -------------------------------------------------------------
// 获取全部星系列表
app.get('/api/galaxies', (req, res) => {
  const rows = galaxyListStmt.all();
  res.set('Cache-Control', 'no-store');
  res.json(rows.map(serializeGalaxy));
});

// 获取单个星系详情（附带该星系的行星列表）
app.get('/api/galaxies/:id', (req, res) => {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: '无效的星系编号' });

  const row = galaxyStmt.get(id);
  if (!row) return res.status(404).json({ error: '未找到该星系' });

  const planets = planetsOfGalaxyStmt.all(id).map(serializePlanet);
  res.json({ ...serializeGalaxy(row), planets });
});

// 获取某个星系下属的全部行星
app.get('/api/galaxies/:id/planets', (req, res) => {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: '无效的星系编号' });

  if (!galaxyStmt.get(id)) return res.status(404).json({ error: '未找到该星系' });
  res.json(planetsOfGalaxyStmt.all(id).map(serializePlanet));
});

// -------------------------------------------------------------
// API：留言
// -------------------------------------------------------------
// 查询指定行星的全部留言（按时间倒序）
app.get('/api/planets/:id/messages', (req, res) => {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: '无效的行星编号' });

  if (!planetStmt.get(id)) return res.status(404).json({ error: '未找到该行星' });
  res.json(messagesStmt.all(id));
});

// 新增留言
app.post('/api/planets/:id/messages', (req, res) => {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: '无效的行星编号' });

  if (!planetStmt.get(id)) return res.status(404).json({ error: '未找到该行星' });

  const raw = typeof req.body?.content === 'string' ? req.body.content : '';
  const content = raw.trim();
  if (!content) return res.status(400).json({ error: '留言内容不能为空' });
  if (Array.from(content).length > 300) {
    return res.status(400).json({ error: '留言最多 300 字' });
  }

  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (!allowMessage(ip)) {
    return res.status(429).json({ error: '留言太频繁，请稍后再试' });
  }

  const result = insertMessageStmt.run(id, content);
  const row = messageByIdStmt.get(result.lastInsertRowid);
  res.status(201).json(row);
});

// 未知 API 返回 JSON 404，而不是回退到首页
app.use('/api', (req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

// -------------------------------------------------------------
// 静态前端 + SPA 回退
// -------------------------------------------------------------
app.use(
  express.static(PUBLIC_DIR, {
    index: 'index.html',
    maxAge: 0
  })
);

app.get('*', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// 统一错误处理（例如 JSON 解析失败）
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: '请求体不是合法 JSON' });
  }
  console.error(err);
  res.status(500).json({ error: '服务器内部错误' });
});

// -------------------------------------------------------------
// 启动服务并打印局域网地址（方便手机/平板访问）
// -------------------------------------------------------------
function lanAddresses() {
  const result = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        result.push(net.address);
      }
    }
  }
  return result;
}

app.listen(PORT, '0.0.0.0', () => {
  console.log('');
  console.log('  深空星系漫游已启动');
  console.log(`  数据库文件  ${dbPath}`);
  console.log(`  本机访问    http://localhost:${PORT}`);
  for (const ip of lanAddresses()) {
    console.log(`  局域网访问  http://${ip}:${PORT}  （手机与电脑需在同一网络）`);
  }
  console.log('');
});

// 退出时关闭数据库，确保 WAL 内容写回
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    try {
      db.close();
    } catch {
      /* 忽略关闭异常 */
    }
    process.exit(0);
  });
}
