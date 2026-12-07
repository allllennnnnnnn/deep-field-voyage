// =============================================================
// 数据库初始化：使用 Node.js 内置的 node:sqlite（无需安装原生模块）
// 数据文件位于 server/data/cosmos.db，首次启动会自动创建并写入种子数据
// =============================================================
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'cosmos.db');
const db = new DatabaseSync(dbPath);

// WAL 模式：读写并发更友好；开启外键约束保证留言与行星的关联完整性
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS galaxies (
    id           INTEGER PRIMARY KEY,
    name         TEXT    NOT NULL,
    catalog      TEXT    NOT NULL,
    type         TEXT    NOT NULL,
    description  TEXT    NOT NULL,
    star_name    TEXT    NOT NULL DEFAULT '参考恒星',
    pos_x        REAL    NOT NULL DEFAULT 0,
    pos_y        REAL    NOT NULL DEFAULT 0,
    pos_z        REAL    NOT NULL DEFAULT 0,
    visual_json  TEXT    NOT NULL
  );

  CREATE TABLE IF NOT EXISTS planets (
    id           INTEGER PRIMARY KEY,
    galaxy_id    INTEGER NOT NULL REFERENCES galaxies(id) ON DELETE CASCADE,
    name         TEXT    NOT NULL,
    kind         TEXT    NOT NULL,
    description  TEXT    NOT NULL,
    color_a      TEXT    NOT NULL,
    color_b      TEXT    NOT NULL,
    size         REAL    NOT NULL DEFAULT 0.6,
    orbit        REAL    NOT NULL DEFAULT 12,
    ring         INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS messages (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    planet_id    INTEGER NOT NULL REFERENCES planets(id) ON DELETE CASCADE,
    content      TEXT    NOT NULL,
    created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );

  CREATE INDEX IF NOT EXISTS idx_planets_galaxy ON planets(galaxy_id);
  CREATE INDEX IF NOT EXISTS idx_messages_planet ON messages(planet_id, id DESC);
`);

module.exports = { db, dbPath };
