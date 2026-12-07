# 深空 · 星系漫游（Deep Field）

交互式宇宙星系漫游网站（纯静态版）。Three.js 程序化渲染 22 个真实形态的星系，进入星系后可查看行星档案并留言。没有后端：星系与行星数据来自静态 JSON，留言保存在浏览器本地。

**在线访问：https://allllennnnnnnn.github.io/deep-field-voyage/**（GitHub Pages）
**本机预览：http://localhost:3000**

---

## 1. 本地预览

要求：Node.js ≥ 18（仅用于起一个静态文件服务器，页面本身无需构建、无需安装依赖）。

```bash
npm start
```

浏览器打开 http://localhost:3000 即可。

也可以使用任意静态服务器，例如：

```bash
python -m http.server 3000 --directory docs
```

> 页面使用 ES Module 与 `fetch` 读取 JSON，必须通过 HTTP 打开；直接双击 `index.html`（file://）无法加载。

## 2. 目录结构

```
.
├── docs/                  ← GitHub Pages 发布的站点根目录
│   ├── index.html         单页骨架：画布、搜索、标签层、行星档案、留言
│   ├── css/style.css      深空玻璃拟态界面，桌面 / 平板 / 手机自适应
│   ├── data/catalog.json  22 个星系 + 67 颗行星的全部数据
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
│   │   ├── api.js          静态数据加载 + 本地留言存储
│   │   └── utils.js        随机数、缓动、格式化等工具
│   └── vendor/             本地打包的 Three.js ES Module（不依赖 CDN）
├── scripts/serve.js       零依赖本地静态服务器
└── package.json
```

## 3. 技术栈

| 依赖 | 说明 |
| --- | --- |
| three | WebGL 渲染；已内置于 `docs/vendor/`，页面离线可用，无需 npm 安装 |
| 无后端 | 数据为静态 JSON；留言使用浏览器 `localStorage` |

前端没有构建步骤，直接以 ES Module 加载。

## 4. 数据与留言

### 4.1 数据文件

`docs/data/catalog.json` 包含两个数组：

- `galaxies[]`：`id, name, catalog, type, description, starName, position: [x, y, z], visual`
- `planets[]`：`id, galaxyId, name, kind, description, colorA, colorB, size, orbit, ring`

`visual` 保存该星系的渲染参数（见 4.3），前端据此实时生成点云星系，无需图片素材。行星的 `galaxyId` 指向所属星系，`orbit` 决定轨道半径。

### 4.2 新增星系 / 行星

直接编辑 `docs/data/catalog.json`：

```json
{
  "id": 23,
  "name": "NGC 1300",
  "catalog": "NGC 1300",
  "type": "棒旋星系 SBbc",
  "starName": "参考恒星",
  "description": "……",
  "position": [10, -20, 30],
  "visual": { "shape": "barred", "radius": 8, "arms": 2, "wind": 0.42 }
}
```

行星追加到 `planets` 数组（`galaxyId` 填 23，`id` 建议用 `星系 id * 100 + 序号`，如 2301）。保存后刷新页面即可，无需重启或构建。

### 4.3 `visual` 渲染参数字典

所有字段均可省略，缺省值在 `docs/js/galaxyBuilder.js` 的 `DEFAULTS` 中。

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

### 4.4 留言

- 每条行星的留言保存在浏览器 `localStorage`（键名 `deepfield.messages.<行星 id>`），每颗行星最多保留 200 条。
- **仅当前浏览器可见**，换设备、换浏览器看不到；清理浏览器数据会删除留言。
- 如果需要跨设备留言，需要重新引入后端存储（旧版 Express + SQLite 代码在 git 历史中可找回）。

## 5. 发布到 GitHub Pages

仓库已按 GitHub Pages 的 `docs/` 目录方式组织：

1. 仓库 Settings → Pages
2. Source 选择 **Deploy from a branch**
3. Branch 选 `main`，文件夹选 `/docs`，保存

稍等 1~2 分钟后访问 `https://<用户名>.github.io/deep-field-voyage/`。之后每次推送到 `main` 都会自动更新。

## 6. 视觉与性能说明

- **HDR 合成**：`docs/js/post.js` 先把场景累加进半浮点缓冲，再统一做 ACES 色调映射与 sRGB 编码。星系核心的高密度点云因此保持暖色层次，而不会直接削顶成纯白。
- **点云亮度 / 大小**：`galaxyBuilder.js` 顶部的 `POINT_VERT` 中 `gl_PointSize` 与 `vColor` 控制单颗星点；各类星系的核球、盘面、晕的密度在各 `addXxx` 函数中。
- **自适应**：小屏（≤900px）自动减少粒子数量（`compact`），标签隐藏避让，面板变为底部抽屉。
- **贴图**：行星、恒星、行星环、星云均为 Canvas 程序化生成，无外部图片请求。

## 7. 交互一览

- 鼠标拖拽旋转 / 滚轮缩放；触摸拖动旋转 / 双指捏合缩放。
- 悬停星系出现柔和高亮，点击后镜头飞入星系内部；`返回深空星图` 回到总览。
- 点击行星（或行星标签）打开档案与留言；回车提交留言。
- 顶部搜索框输入星系或行星名称后回车：镜头平滑定位，无下拉列表。
- 搜索支持模糊匹配（名称、编号 M31 / NGC 5128 等），未命中会提示。
