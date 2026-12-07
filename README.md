# 深空 · 星系漫游（Deep Field）

交互式宇宙星系漫游网站。Three.js 渲染 22 个真实形态的星系，进入星系后可查看行星档案并留言；数据由 Express + SQLite 持久化，换设备打开同一地址即可看到相同的留言。

**本机访问：http://localhost:3000**
**手机 / 平板访问（需与电脑同一 Wi-Fi）：http://10.20.201.124:3000**

> 局域网 IP 取决于当前网络。每次 `npm start` 终端都会打印实际可用的「局域网访问」地址；若 IP 变化，以启动输出为准。

---

## 1. 快速启动

要求：**Node.js ≥ 22.13（推荐 24 LTS）**，无需安装独立数据库。

```bash
npm install
npm start
```

浏览器打开 http://localhost:3000 即可。首次启动会自动建库并写入 22 个星系、67 颗行星的种子数据。

其他命令：

```bash
npm run seed     # 重新同步种子数据（见 4.3，覆盖种子星系的修改，不影响留言）
PORT=3001 npm start   # 更换端口（Windows PowerShell：$env:PORT=3001; npm start）
```

## 2. 目录结构

```
.
├── server/
│   ├── index.js        Express 入口：REST API + 静态页面 + 留言限流
│   ├── db.js           SQLite 建库建表（node:sqlite，WAL，外键）
│   ├── seed.js         22 个星系 / 67 颗行星的种子数据与同步脚本
│   └── data/cosmos.db  运行后自动生成的数据库（含 WAL 文件）
├── public/
│   ├── index.html      单页骨架：画布、搜索、标签层、行星档案、留言
│   ├── css/style.css   深空玻璃拟态界面，桌面 / 平板 / 手机自适应
│   ├── js/
│   │   ├── main.js         入口：渲染循环、相机飞行、场景切换、搜索
│   │   ├── universe.js     星系总览场景（22 个星系、标签、悬停）
│   │   ├── interior.js     星系内部场景（中心恒星 + 行星 + 行星环）
│   │   ├── galaxyBuilder.js 程序化星系建模（旋臂、尘埃、喷流、潮汐尾…）
│   │   ├── post.js         HDR 合成 + ACES 色调映射（避免核心过曝成纯白）
│   │   ├── scenery.js      背景星场、银河带、星云
│   │   ├── textures.js     行星 / 恒星 / 行星环 / 星云程序化贴图
│   │   ├── controls.js     惯性阻尼轨道相机（鼠标、滚轮、触摸）
│   │   ├── ui.js           标签投影避让、搜索、档案、留言、转场
│   │   ├── api.js          后端接口封装
│   │   └── utils.js        随机数、缓动、格式化等工具
│   └── vendor/             本地打包的 Three.js ES Module（不依赖 CDN）
└── package.json
```

## 3. 技术栈与依赖

| 依赖 | 版本 | 用途 |
| --- | --- | --- |
| express | ^4.21.2 | HTTP 服务、JSON API、静态资源 |
| three | ^0.187.0 | WebGL 渲染（`public/vendor` 内已放好 ES Module，离线可用） |
| node:sqlite | Node 内置 | 数据库（无需 npm 原生模块、无需额外服务） |

前端没有构建步骤，直接以 ES Module 加载；`three` 的 npm 依赖仅用于锁定版本，页面实际引用 `public/vendor/three.module.js`。

## 4. 数据库

### 4.1 位置与表结构

数据库文件：`server/data/cosmos.db`（WAL 模式，另有 `-wal` / `-shm` 文件）。

- `galaxies`：`id, name, catalog, type, description, star_name, pos_x, pos_y, pos_z, visual_json`
- `planets`：`id, galaxy_id, name, kind, description, color_a, color_b, size, orbit, ring`
- `messages`：`id, planet_id, content, created_at`

`visual_json` 保存该星系的渲染参数（见 6.2），前端据此实时生成点云星系，无需额外图片素材。

### 4.2 备份与迁移

停止服务后复制 `server/data/cosmos.db` 即可备份；将备份文件放回同一路径即可恢复。留言写入后立即可见，换电脑只需带走这个文件。

### 4.3 种子同步的注意点

- 首次启动（`galaxies` 表为空）自动写入种子数据。
- `npm run seed` 以 `id` 为准做 upsert：**会覆盖种子中同 id 星系 / 行星的手改内容**，但不会动留言。
- 若要长期手工维护数据，建议直接改数据库（或用 API 新增的行/行星），不要再次执行 seed。

## 5. API

所有接口返回 JSON；留言最多 300 字，同一 IP 每分钟最多 10 条。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/galaxies` | 全部星系（含 `visual` 渲染参数） |
| GET | `/api/galaxies/:id` | 单个星系详情（附带 `planets` 数组） |
| GET | `/api/galaxies/:id/planets` | 某星系的行星列表 |
| GET | `/api/planets/:id/messages` | 某行星的留言（倒序，最多 200 条） |
| POST | `/api/planets/:id/messages` | 新增留言，body：`{ "content": "……" }` |

示例：

```bash
curl http://localhost:3000/api/galaxies
curl http://localhost:3000/api/galaxies/2/planets
curl -X POST http://localhost:3000/api/planets/202/messages \
  -H "Content-Type: application/json" \
  -d "{\"content\":\"从这里看仙女座，像一枚倾斜的银盘。\"}"
```

## 6. 新增 / 修改星系与行星

### 6.1 添加一个星系

编辑 `server/seed.js` 的 `GALAXIES` 数组，追加一项，然后执行 `npm run seed`：

```js
{
  id: 23,                          // 唯一；行星建议用 id * 100 + 序号
  name: 'NGC 1300',
  catalog: 'NGC 1300',
  type: '棒旋星系 SBbc',
  starName: '参考恒星',            // 显示在内部场景标题；不想要可写此默认值
  description: '……',
  position: [10, -20, 30],         // 总览场景中的三维坐标，建议与现有星系错开
  visual: { /* 见 6.2 */ },
  planets: [
    {
      id: 2301,
      name: 'NGC 1300-b',
      kind: 'gas',                 // ocean / desert / gas / ice / rock 等，用于标签分类
      colorA: '#d3b184',
      colorB: '#8b5b3d',
      size: 0.8,
      orbit: 13.5,
      ring: 0,                     // 1 表示带行星环
      description: '……'
    }
  ]
}
```

总览中星系标签、点击拾取范围、光晕都会随 `visual.radius` 自动生成；行星标签、轨道、自转与档案均来自上表字段。

### 6.2 `visual` 渲染参数字典

所有字段均可省略，缺省值在 `public/js/galaxyBuilder.js` 的 `DEFAULTS` 中。

| 字段 | 说明 |
| --- | --- |
| `shape` | `spiral` / `barred` / `edgeon` / `elliptical` / `irregular` / `ring` / `pair` / `collision` |
| `radius` | 星系视觉半径（场景单位），默认 8；同时决定标签与拾取范围 |
| `inclination` | 盘面倾角（度），0 为正对、90 为侧视 |
| `positionAngle` | 盘面在屏幕上的旋转角（度） |
| `arms` / `wind` | 旋臂数量与缠绕强度 |
| `barLength` | 棒结构长度占半径比例（`barred` 有效） |
| `coreColor` / `diskColor` / `hiiColor` | 核球、盘面、电离氢区的色调 |
| `hiiBoost` | 粉色恒星形成区的密度倍率 |
| `flocculent` | 是否使用松散的絮状旋臂 |
| `axisRatio` | 椭圆星系的轴比（`elliptical`） |
| `density` | 点云密度倍率，默认 1 |
| `dust` | 尘埃带：`{ type: 'ring'/'band'/'arc', radius, thickness, strength, angle, span, offsetY }` |
| `jet` | M87 式相对论性喷流（`elliptical`） |
| `filaments` / `filamentColor` | M82 式垂直盘面的红色星风（`edgeon`） |
| `globulars` | 球状星团散布（`elliptical`） |
| `companion` | 伴星系：`{ radius, distance, angle, color, shape }` |
| `bridge` / `tails` | 潮汐桥 / 潮汐尾（相互作用星系） |
| `ringRadius` / `spokes` | 环状星系的环半径比例与轮辐 |
| `labelOffset` | 标签相对星系中心的偏移 `[x, y]`（场景单位） |

### 6.3 只改文字或加行星

- 直接改数据库：`galaxies.description`、`planets.description` 等字段。
- 或改 `seed.js` 后运行 `npm run seed`（注意 4.3 的覆盖行为）。
- 新增行星时保证 `id` 唯一、`galaxy_id` 指向已存在的星系；`orbit` 决定轨道半径，建议从内到外递增。

## 7. 视觉与性能说明

- **HDR 合成**：`public/js/post.js` 先把场景累加进半浮点缓冲，再统一做 ACES 色调映射与 sRGB 编码。星系核心的高密度点云因此保持暖色层次，而不会直接削顶成纯白。
- **点云亮度 / 大小**：`galaxyBuilder.js` 顶部的 `POINT_VERT` 中 `gl_PointSize` 与 `vColor` 控制单颗星点；各类星系的核球、盘面、晕的密度在各 `addXxx` 函数中。
- **自适应**：小屏（≤900px）自动减少粒子数量（`compact`），标签隐藏避让，面板变为底部抽屉。
- **贴图**：行星、恒星、行星环、星云均为 Canvas 程序化生成，无外部图片请求。

## 8. 手机访问与排障

1. 电脑与手机连接同一 Wi-Fi，启动服务后终端会打印「局域网访问」地址。
2. 手机浏览器打开该地址；若无法访问，检查 Windows 防火墙是否允许 Node 监听 3000 端口，或换用 `PORT` 环境变量。
3. 若命令行提示 `node:sqlite` 不存在：Node 版本过低，请升级到 22.13+（推荐 24 LTS）。
4. 端口被占用：`PORT=3001 npm start`（PowerShell 用 `$env:PORT=3001; npm start`）。
5. 写留言提示「太频繁」：同一 IP 每分钟限 10 条，稍等即可。

## 9. 交互一览

- 鼠标拖拽旋转 / 滚轮缩放；触摸拖动旋转 / 双指捏合缩放。
- 悬停星系出现柔和高亮，点击后镜头飞入星系内部；`返回深空星图` 回到总览。
- 点击行星（或行星标签）打开档案与留言；回车提交留言。
- 顶部搜索框输入星系或行星名称后回车：镜头平滑定位，无下拉列表。
- 搜索支持模糊匹配（名称、编号 M31 / NGC 5128 等），未命中会提示。
