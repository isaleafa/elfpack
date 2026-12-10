<div align="center">

<img src="./public/brand-icon.png" alt="ElfPack 图标" width="72" />

# 精灵卡包 · ElfPack 2026

**在浏览器里手撕 3D 复古像素圣诞卡包 —— 0 登录、不依赖 Three.js、0 外接大模型成本。**

[在线试玩](https://elfpack.isaleafa.cv) · [English](./README.md)

</div>

---

ElfPack 是一个轻量、可自托管的复古像素圣诞集换卡小站。你可以用鼠标或手指沿着顶部铝箔封口一点点撕开 3D 卡包、体验五连翻牌、收集 100 张精绘像素圣诞卡、把抽到的重复卡打包成一次性 3D 赠卡链接发给朋友、做一套 16 型圣诞人格测试，还能一键生成自己的百卡收藏战绩海报。

<div align="center">
  <img src="./docs/assets/showcase-poster.png" alt="ElfPack 2026 百卡收藏战绩海报预览" width="460" />
</div>

## 主要玩法与亮点

- **原生 WebGL 1 手写 3D 铝箔卡包（无 Three.js）**
  - 顶点撕裂卷曲变形、实时法线重算、金属压纹高光与全息镭射 Shader 全部用原生 WebGL 1 手写（`src/components/FoilPack3D.tsx`），无重型 3D 运行时包袱。
  - 沿顶部虚线拖动可自由控制撕开进度（松手即停驻，接着从断点续撕）；拖动袋身可 360° 旋转观赏；无 WebGL 环境自动降级为完整可用的 2D 高清闪卡模式。
  - **撕口透光悬念**：手撕过半时，如果包内藏着 `SSR`、`UR` 或 `0.1% 彩虹隐藏卡`，已撕开的封口缝隙会提前泄出玫瑰金 / 24K 纯金 / 彩虹流光，叠加心跳微颤、上扬泛音与手机触觉微震。
- **单包手撕 + 五连翻牌舞台**
  - 支持单包沉浸手撕，也可切到「五连翻牌」看 5 张 3D 卡片从袋口滑出并扇形展开，逐张翻开或一键全开。
  - 内置 **自动连开（Auto-Rip）**，可选「出 UR/彩虹停」「出 SSR+ 停」「出新卡停」或「手动才停」。
- **100 张精绘像素卡与无剧透图鉴**
  - 5 档金属 / 彩虹稀有度与独立掉率：`60.9% N`（青铜）· `28% SR`（白银）· `10% SSR`（玫瑰金）· `1% UR`（24K 纯金）· `0.1% 彩虹隐藏`。
  - `/dex` 图鉴里未解锁卡槽全部采用统一的神秘 `?` 格纹卡背，严格不泄露稀有度。
  - 抽卡页轻点卡面或点「查看大图」即可原地打开和图鉴一致的 360° 鉴赏弹窗（支持放大看字、微信长按存图版、高清 PNG 下载）。
- **收集里程碑解锁 3D 卡包皮肤**
  - 随图鉴收集解锁 4 套限定铝箔包装（纯换装、不改概率）：**红金圣诞**（默认）、**极光冰蓝**（收集满 10 张）、**黑金典藏**（收集满 30 张）、**霓虹隐藏**（抽到任意 `0.1%` 彩虹隐藏卡）。
- **0 登录跨设备同步 & 好友 3D 赠卡**
  - 图鉴默认存在浏览器 `localStorage`，通过 28 位带校验和的存档码（`ELFPACK1-...`）在手机和电脑间同步解锁记录。
  - 抽到重复卡（`×2` 及以上）可在详情弹窗里原地生成一次性 `/gift/<token>` 赠卡链接，消耗 1 张余卡（自己始终至少留 1 张），朋友点开即可亲手 3D 撕包入库。
- **16 型圣诞人格测试 & 一键战绩海报**
  - `/quiz`：16 道 5 档量表题测出你的圣诞人格（`CWEG`–`PKLM`），服务端生成 750×1050 高清 PNG 分享图并附赠一张专属卡。
  - `/dex`：纯前端 Canvas 一键绘制 `1080×1560` 复古像素风收藏战绩海报，自动汇总进度、5 档稀有度统计、最稀有的前 6 张卡面、自定义昵称以及你的圣诞人格徽章。
- **0 依赖 Web Audio 复古音效**
  - 铝箔撕裂沙沙声、8-bit 解锁和弦、稀有翻牌蓄力音与按键反馈全部由浏览器原生 Web Audio API 实时合成（`src/lib/sfx.ts`）。
- **实时统计看板（`/live`）**
  - 聚合展示访问量、抽卡数、各稀有度掉落分布、人格测试统计与近期稀有掉落记录。

## 技术栈

| 层级 | 选型 |
| --- | --- |
| 框架 | Next.js 15 (App Router) + React 19 + TypeScript |
| 样式与字体 | Tailwind CSS v4 + 像素标题字体（Fusion Pixel 子集 + Silkscreen） |
| 3D 与音效 | 原生 WebGL 1 + Canvas 2D 动态纹理 + Web Audio API（无外部 3D/音频库） |
| 卡图导出 | Next.js `ImageResponse` + 裁剪中文字体子集 + LRU 缓存 |
| 持久化 | 默认零配置写入 `.local-data/` 本地 JSON；配置 `DATABASE_URL` 后自动切换 Neon Postgres + Drizzle ORM |
| 测试 | Vitest（`pnpm test`） |
| 部署 | 多阶段 Docker（`node:22-alpine`）+ 可选 Cloudflare Tunnel |

## 本地运行

环境要求：**Node.js 20+** 与 **pnpm 10+**。

```bash
git clone git@github.com:isaleafa/elfpack.git
cd elfpack
pnpm install
pnpm dev
```

打开 [http://localhost:3000](http://localhost:3000) 即可直接开撕。

### 常用命令

```bash
pnpm dev        # 启动本地开发服务（Turbopack）
pnpm build      # 生产构建
pnpm start      # 启动生产服务
pnpm typecheck  # TypeScript 类型检查
pnpm test       # 运行 Vitest 单元测试
pnpm lint       # ESLint 检查
```

## Docker 自托管

仓库已自带 `Dockerfile` 与 `docker-compose.yml`。默认监听 `3088` 端口，并将赠卡与 `/live` 统计持久化在宿主机 `./data` 目录，无需额外数据库即可启动：

```bash
docker compose build elfpack
docker compose up -d --no-deps elfpack
```

如需配合 Cloudflare Tunnel 暴露公网，把你的隧道凭证与 `config.yml` 放进 `./cloudflared/` 目录后执行 `docker compose up -d` 即可。

### 环境变量

所有环境变量均为可选：

| 变量名 | 默认值 | 说明 |
| --- | --- | --- |
| `ELFPACK_DATA_DIR` | `./.local-data`（Docker 内为 `/app/.local-data`） | 本地 JSON 持久化目录（`gifts.json`、`analytics.json`） |
| `DATABASE_URL` | *（留空）* | 可选 Neon Postgres 连接串，填了则将赠卡数据存入数据库 |
| `ELFPACK_GIFT_IP_HOURLY_LIMIT` | `60` | 单 IP 每小时创建赠卡链接上限 |
| `ELFPACK_GIFT_GLOBAL_HOURLY_LIMIT` | `20000` | 全局每小时创建赠卡链接上限 |

## 目录速览

```text
src/
├── app/
│   ├── page.tsx                  # 首页：单包手撕与五连翻牌舞台
│   ├── dex/page.tsx              # 百卡图鉴、存档码同步与战绩海报入口
│   ├── quiz/page.tsx             # 16 型圣诞人格测试
│   ├── gift/[giftToken]/page.tsx # 好友赠卡领取与 3D 拆包页
│   ├── live/page.tsx             # 全站聚合统计看板
│   └── api/                      # 卡图/人格 PNG 渲染、赠卡与埋点接口
├── components/
│   ├── FoilPack3D.tsx            # 原生 WebGL 1 3D 铝箔卡包、透光悬念与五连舞台
│   ├── FoilPack2DFallback.tsx    # 无 WebGL 自动降级 2D 闪卡模式
│   ├── MultiPackFiveDraw.tsx     # 五连翻牌控制与自动连开逻辑
│   ├── CardInspectorModal.tsx    # 共享 360° 卡片详情、静态存图与赠卡弹窗
│   ├── PackSkinSelector.tsx      # 里程碑卡包皮肤切换栏
│   ├── RareCardSpotlight.tsx     # SSR / UR / 彩虹卡背光特写弹窗
│   └── DexPosterModal.tsx        # 前端 1080×1560 战绩海报预览与下载
└── lib/
    ├── cardDex.ts                # 100 张卡面数据与抽卡概率引擎
    ├── holidayMbti.ts            # 16 道圣诞人格题目与 16 型档案
    ├── collection.ts             # 本地图鉴存储、存档码编解码与首次提示状态
    ├── packSkins.ts              # 4 款卡包皮肤定义与解锁条件
    ├── dexPoster.ts              # Canvas 2D 收藏战绩海报渲染器
    ├── sfx.ts                    # Web Audio API 复古音效合成器
    ├── giftStorage.ts            # 双后端赠卡存储（本地 JSON / Neon Postgres）
    └── security.ts               # 高熵凭证、常量时间摘要比对与滑动窗口限流
```

## 致谢

- **Fusion Pixel Font（缝合像素字体）**：[TakWolf](https://github.com/TakWolf/fusion-pixel-font)（SIL OFL 1.1 协议，详见 `public/fonts/elfpack-ui-pixel-OFL.txt`）
- **Silkscreen** 像素字体（通过 `next/font/google` 引入）
- 基于 Next.js、Tailwind CSS 与原生 WebGL 1 构建

## 开源协议

基于 [MIT](./LICENSE) 协议开源 © 2026 isaleafa。仓库内附带的第三方字体遵循其原有开源协议（见 `public/fonts/elfpack-ui-pixel-OFL.txt`）。
