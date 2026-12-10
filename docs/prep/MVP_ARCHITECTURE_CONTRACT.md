# ElfPack 48h MVP 架构与接口契约（开赛蓝图 · 零业务代码）

> 用途：12/13 02:00（北京时间）开赛哨响后，三模型直接照此契约并行开工——
> - **Antigravity（前端全权）**：按本契约 + `VISUAL_SPEC.md` 编写全部页面、3D 铝箔卡包、手撕动画与静态 PNG 出图；
> - **`pi-worker`（后端常规）**：按本契约搭建 Drizzle schema、API 路由、目录硬筛与本地加权匹配引擎；
> - **`codex-worker`（安全与终审）**：核验双凭证鉴权、原子预占防刷、隐私裁剪与推分支终审。

---

## 1. 路由清单（48h 冻结范围，绝不扩边）

| 路由 | 角色 | 核心功能 | 缓存/隐私策略 |
|---|---|---|---|
| `/` | 公开首页 | 复古街机落地页：直接选「发 1v1 卡包给 TA」或「自己先撕一包（0 LLM）」 | 允许静态/边缘缓存 |
| `/solo` | 独享模式 | 0 登录、纯本地 4 题 + 3D 撕卡包 + PvZ 解锁 + `<img src="/api/card-png?...">` 长按存图 | 0 LLM 调用、0 写库（仅可选匿名计数） |
| `/create` | 送礼人 | 选市场/预算/关系/最迟日 → `POST /api/packs` → 展示**双凭证防覆盖页** | `Cache-Control: no-store` |
| `/p/[inviteToken]` | 收礼人 | 预览 GET 只回通用静态卡包 OG；首屏二选一授权（纯玩 vs 帮 TA 挑礼）→ 4 题 → 3D 撕卡 + 存图 + **立即删除共享线索**按钮 | 邀请 token 不可读任何结果 |
| `/r/[resultToken]` | 送礼人私密页 | 查看状态（等待 / 0–3 条建议 + 外链 +「就选这个」/ 空集放宽重试 / 已删过期） | `no-store`、`Referrer-Policy: no-referrer`、**禁用 PostHog 自动埋点与回放** |
| `/live` | 评委实时看板 | 服务端聚合去重漏斗（区分团队/互测/外部种子）+ 匹配响应时延指标 | 30s 缓存，绝不展示用户原话 |
| `/evidence` | 评委证据页 | 带时间戳外部分发链接 + 早期用户反馈与迭代记录 + 经授权真人双机配对案例 + 5 组盲测原始记录 | 静态人工维护 |

---

## 2. 数据库表结构草案（Neon Postgres + Drizzle）

### `packs`（每个 1v1 邀请一行，双高熵 token 哈希隔离）
- `id`: `uuid` PK
- `invite_token_hash`: `text` UNIQUE NOT NULL（SHA-256，仅用于收礼人侧）
- `result_token_hash`: `text` UNIQUE NOT NULL（SHA-256，仅用于送礼人侧）
- `delete_token_hash`: `text` NULL（收礼人提交共享后签发，绑定撤回删除权）
- `cohort`: `enum('team', 'demo', 'discord_test', 'external_seed', 'organic')` DEFAULT `'organic'`（严格隔离自测数据）
- `lang`: `enum('en', 'zh')` NOT NULL（锁定邀请语言，页面仍可切）
- `market`: `enum('US', 'CN')` NOT NULL
- `budget_tier`: `enum('under_30', '30_59', '60_119', '120_plus', 'cn_under_100', 'cn_100_249', 'cn_250_499', 'cn_500_plus')` NOT NULL
- `relationship`: `enum('friend', 'partner', 'coworker', 'family')` NOT NULL
- `need_by`: `enum('within_24h', 'dec_20', 'dec_24', 'after_xmas')` NOT NULL
- `giver_label`: `varchar(16)` NULL（仅送礼人结果页可见）
- `status`: `enum('pending', 'ready', 'deleted', 'expired')` DEFAULT `'pending'`
  - *铁律*：收礼人若选「纯撕卡玩玩」，**绝不更新此表状态**（保持 `pending`）。
- `recipient_tags_json`: `jsonb` NULL（仅存封闭 enum：`{ vibes: [], excludes: [], deliveryPref: '' }`，0 自由文本）
- `recommendations_json`: `jsonb` NULL（持久化匹配结果，刷新只读）
- `picked_sku_id`: `varchar(64)` NULL（送礼人点击「就选这个」后记录）
- `copied_invite_at` / `opened_at` / `submitted_at` / `giver_viewed_at` / `picked_at`: `timestamptz` NULL（构成 `/live` 精确服务端去重漏斗）
- `expires_at`: `timestamptz` NOT NULL（默认创建后 14 天）
- `created_at`: `timestamptz` DEFAULT `now()`

> 注：因默认 0 外接推理 API，不设 `inference_logs` 审计表，架构减至单表 `packs`，48h 内极简稳健。

---

## 3. API 契约与安全红线

1. **`POST /api/packs`**（创建 1v1）
   - 校验：全 enum 白名单 + IP 速率限制（如 10 次/小时）。
   - 返回：`{ inviteUrl, resultUrl, expiresAt }`（仅此一次返回明文高熵 token，服务端只落盘 SHA-256 哈希）。
2. **`POST /api/packs/[inviteToken]/track-copy`**（可选轻量代理指标）
   - 记录送礼人点击「复制卡包链接」的 `copied_invite_at`。
3. **`POST /api/packs/[inviteToken]/submit`**（收礼人授权提交）
   - **幂等原子更新**：`UPDATE packs SET status = 'ready', recipient_tags_json = $2, recommendations_json = $3, submitted_at = now(), delete_token_hash = $4 WHERE invite_token_hash = $1 AND status = 'pending' RETURNING *`。重复提交直接返回已有卡面与状态，不覆盖原数据。
   - **纯本地目录硬筛 + 加权排序引擎（< 50ms，0 外接 API）**：
     - 服务端先按 `market` + `budget_tier` + `need_by` + Q2 `excludes` 硬筛临期目录；
     - 再按 Q1 `vibeTags` 命中权重 + Q3 交付形态权重 + `relationship` 适配分排序取 Top 0–3；
     - 依据命中的偏好标签与避雷标签组合生成结构化推荐理由与避雷提示（不向任何第三方 AI 传输数据）。
   - 返回：`{ cardSeed, deleteToken }`（绝不返回预算、关系或推荐商品，确保收礼人端零泄露）。
4. **`DELETE /api/packs/[inviteToken]/clues`**（收礼人随时删除）
   - 携带 `deleteToken` 校验哈希通过后，清空 `recipient_tags_json`、`recommendations_json`，置 `status = 'deleted'`。
5. **`GET /api/results/[resultToken]`**（送礼人跨端取回）
   - 严格校验 `result_token_hash`；响应头强制 `Cache-Control: no-store`、`Referrer-Policy: no-referrer`。
   - 首次读取 `ready` 状态时写入 `giver_viewed_at`。
6. **`POST /api/results/[resultToken]/pick`**（记录送礼人选中建议）
   - 写入 `picked_sku_id` 与 `picked_at`；支持空集时带新 `budget_tier` / `need_by` 触发一次同目录重算（仍走硬上限保护）。
7. **`GET /api/card-png`**（公开卡片静态 PNG，供 `<img src>` 微信长按保存）
   - 仅接受固定白名单参数（`charId`、`rarity`、`lang`、`stats`、`quoteIdx`、`no`），绝不接受任意自由文本！
   - 使用预栅格化像素角色 PNG + `COPY_AND_FLOW.md` 冻结词表裁剪子集中文字体，整包严控 `< 500 KB`。

---

## 4. 本地确定性匹配打分契约（0 外接 API，毫秒级输出）

- **硬筛**：`market` 精确匹配 ∧ `budget_tier` 半开区间匹配 ∧ (`excludes ∩ sku.excludeFlags = ∅`) ∧ (`need_by !== 'within_24h' || sku.canObtainWithin24h`)。
- **加权排序分**：
  - `+30` / 每命中一个 Q1 `vibeTag`；
  - `+20` / 命中 Q3 偏好的 `deliveryType`（若选 `any_good` 则 `instant_digital` 额外 `+5` 降低临期翻车率）；
  - `+10` / 命中 `relationship` 推荐亲密度；
  - 同分按 `instant_digital > experience_voucher > local_pickup` 稳定排序，取前 3 条（允许 0–3 条）。
- **定制文案组装**：按「命中的偏好标签 + 躲开的避雷标签 + 临期交付提示」模板化生成自然、简洁的 `whyItFits` 与 `avoidWarning`。

---

## 5. `/live` 可信统计口径（防自刷抗辩）

- 顶部显著时间窗：`Since Dec 13, 2026 02:00 UTC+8`；默认筛选切换器：**`External Users Only（默认）`** vs `All incl. Team/Demo`。
- 核心漏斗（计量单位一律写「Unique Packs / 唯一邀请」）：
  1. `Packs Created`（唯一邀请创建数）
  2. `Invite Copied`（复制邀请代理数）
  3. `Opt-In Submitted`（收礼人知情授权提交数）
  4. `Giver Viewed`（送礼人跨端回看结果数）
  5. `Gift Picked`（送礼人主动点击「就选这个」数）
- **彻底撤掉无归因 K 因子**；搭配 `/evidence` 的用户反馈与迭代日志呼应 NERDCONF 核心评审口径。

---

## 6. 60 秒双手机 Demo 视频分镜（提交日照拍不返工）

| 时间 | 画面 | 讲述重点 |
|---|---|---|
| `0:00–0:08` | **手机 A（送礼人）**：选美国、`$30–$59`、好友、`By Dec 24` → 复制并存好私密结果链接 → 发邀请链接 | 6 天后就是圣诞，怎么不暴露预算又能挑对礼物？ |
| `0:08–0:26` | **手机 B（收礼人）**：点开邀请 → 明确看到二选一透明授权 → 点选 4 道快题 → **手撕 3D 铝箔卡包（停一下偷看再拉断）→ 白光炸裂 + PvZ 圣光解锁 3D 像素全息卡 → 旋转把玩 + 长按存图** | 对方玩得开心还能晒卡，且完全知情自愿、数据不发第三方、可随时删除 |
| `0:26–0:44` | **切回手机 A（另一个浏览器）**：用之前存的私密链接打开 → 看到从美国临期目录里排出的 3 条当天可买礼物 + 精准避雷提示 → 点击「就选这个」+ 跳转商家页 | 双边真实闭环：预算零泄露，直接解决临期买啥的痛点 |
| `0:44–0:60` | **桌面端切 `/live` 与 `/evidence`**：展示剔除团队后的真实外部漏斗数字、1 个经同意的真人反馈 + 根据反馈做的迭代记录与 5 组盲测对比 | 真上线、真用户、真迭代，Merry Shipmas! |
