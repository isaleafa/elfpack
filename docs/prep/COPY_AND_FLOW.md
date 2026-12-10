# ElfPack 双语文字原型与 4 题结构化设计（v2 · Codex 审稿修补版）

> 用途：用于 12/9–12/10 找非团队朋友做跨设备纸面/口头走查（重点验收：收礼人能准确复述「答完谁看到什么」，送礼人不会被剪贴板覆盖弄丢结果链接），并作为静态 PNG 中文字体子集裁剪的完整词表来源。

---

## 1. 全站统一口径（防穿帮、防误解）

| 位置 | English (US) | 中文 |
|---|---|---|
| 首页主标 | **Rip a Holiday Card. Nail Their Gift.** | **撕一包圣诞像素卡，顺手挑准 TA 的礼物。** |
| 首页副标 | Play a 30-second retro ElfPack card pull—solo for fun, or send a pack so your friend can opt in to share gift clues. Budget & final pick stay secret. | 30 秒复古街机圣诞抽卡：自己玩纯爆梗，发给朋友还能让 TA 自愿留下挑礼线索。你的预算和最终礼物全程保密。 |
| 主 CTA 1 | **Create a 1v1 Gift Pack** | **发一包给 TA（挑礼物）** |
| 主 CTA 2 | **Play Solo Pack (Free)** | **我自己先撕一包** |
| 邀请 OG 标题 | `Someone sent you a Retro Holiday ElfPack!` | `有人给你寄来一包圣诞复古像素卡！` |
| 邀请 OG 副文 | Rip open your 2026 Holiday Persona Card in 30s (optional: help them pick your gift). | 30 秒撕出你的 2026 圣诞限定角色卡（可选顺手帮 TA 避雷挑礼）。 |

> 注：邀请页与 OG 统一使用中性称呼（`Someone` / `有人`），不再把「收礼人备注名」误当成发送人名称。

---

## 2. 1v1 完整流程与双链接防丢交互文案

### Step A：送礼人创建页（Giver Setup）
- **输入字段（全选项；备注名仅在送礼人自己的结果页展示，不出现在邀请页与公开墙）**：
  1. **你的内部备注 / Private Label for Your Result Page**（可选，限 16 字，如 `Alex` / `老王`，仅送礼人结果页可见）
  2. **地区与币种 / Market**：`United States (USD)` | `中国大陆 (CNY)`
  3. **预算区间（半开区间，严格保密）**：
     - US: `Under $30 (< $30)` / `$30–$59` / `$60–$119` / `$120+`
     - CN: `< ¥100` / `¥100–¥249` / `¥250–¥499` / `¥500+`
  4. **关系 / Relationship**：`Close Friend 铁哥们/闺蜜` / `Partner 伴侣` / `Coworker / Group 同事/局友` / `Family 家人`
  5. **最迟用礼日 / Need it by**：`Within 24h (Instant / Same-Day)` / `By Dec 20` / `By Dec 24–25` / `After Christmas`
- **提交后双凭证防覆盖交互（修补“复制邀请覆盖结果链接”剪贴板陷阱）**：
  - **区域 1：第 1 步 · 先粘贴保存你的私密结果链接**
    - 文案（EN）：*No login needed. Copy this private link AND paste it into Notes / Bookmark first—copying the invite link below will overwrite your clipboard!*
    - 文案（ZH）：*免登录设计。请先复制这条私密结果链接，并**立刻粘贴存到备忘录 / 微信收藏**——点下面复制邀请链接会覆盖你的剪贴板！*
    - 展示**可长按选中的完整 URL 文本框** + 按钮：`Copy Private Result Link` / `复制私密结果链接`（点击后只标 **`已复制，请先去粘贴保存 / Copied — Paste & Save Now`**，绝不误标「已保存」）。
    - 勾选确认框：`I've pasted/bookmarked my private link` / `我已把私密结果链接存好了`（勾选后再高亮第 2 步发包按钮）。
  - **区域 2：第 2 步 · 复制卡包链接发给 TA**
    - 文案（EN）：*This link only opens the ElfPack card game. It never reveals your budget or opens your result page.*
    - 文案（ZH）：*这条链接只用来撕卡包，绝不会泄露你的预算，也打不开你的结果页。*
    - 按钮：`Copy Pack Link` / `复制卡包链接发给 TA`

### Step B：收礼人首屏（知情二选一授权门，逻辑零冲突）
- 顶部展示复古卡包封绘 + `Someone sent you a 2026 Holiday ElfPack!` / `有人给你寄来一包 2026 圣诞复古像素卡！`
- **两个同等视觉权重的按钮**：
  - **按钮 A**：`Rip Pack + Share Gift Clues` / `撕卡包 + 顺手帮 TA 挑礼物`
    - 下方说明（EN）：*Get your pixel card. Your selected tags are matched locally against our gift catalog so the sender ONLY receives gift picks & avoid-tips (no third-party AI sharing; kept for 14 days; deletable anytime right after opening).*
    - 下方说明（ZH）：*你会拿到专属圣诞像素卡；你的选项标签仅在本地目录匹配挑礼建议与避雷提示发给邀请人（不传给第三方 AI，最多保留 14 天，拆完页底部可随时一键删除）。*
  - **按钮 B**：`Just Play for Fun` / `我就纯撕卡玩玩`
    - 下方说明（EN）：*100% local card pull. Nothing is sent back, and the sender won't be notified.*
    - 下方说明（ZH）：*100% 纯本地抽卡出图，不会上传任何数据，也不会通知邀请人。*

### Step C：结构化 4 题（3 题实用信号 + 1 题卡包梗，全封闭选项）

> 规则锁定：
> - **Q1（多选，1–2 项 +「继续」按钮）**：`vibeTags` **只参与排序加权，绝不做硬筛剔除**。
> - **Q2（多选，0–2 项 +「无特别避雷」快捷项 +「继续」按钮）**：仅以所选与 SKU `excludeFlags` 的交集做**硬筛剔除**。
> - **Q3（单选，点选即走）**：**默认只作排序加权**；仅当收礼人明确勾选「只接受电子/即时」或「只接受实物」时才触发硬筛（降低 0 结果风险）。
> - **Q4（单选，点选即走）**：仅用于本地像素角色与稀有度出卡，不参与礼物硬筛。

#### Q1（多选 1–2 项，带「继续 / Next」按钮 · 偏好排序信号）
- **EN**: *"A sudden snow day frees up your Saturday. Pick 1–2 vibes you'd love:"*
- **ZH**：*「突然多出一整个冬日周末，选 1–2 个最戳你的放松方式：」*
  - `cozy_home` — EN: `Warm drinks, blankets & cozy home vibes` / ZH: `热饮、舒适居家与窝在家里提升幸福感`
  - `food_treat` — EN: `Great coffee, snacks, or a killer meal` / ZH: `精品咖啡、好吃的零食或一顿大餐`
  - `tech_desk` — EN: `Upgrading my desk, gadgets, or everyday gear` / ZH: `升级桌面数码、实用工具或随身装备`
  - `play_craft` — EN: `Games, books, music, or hands-on hobbies` / ZH: `游戏、阅读、音乐或动手类爱好`
  - `out_exp` — EN: `Getting out: movies, shows, spa, or a mini adventure` / ZH: `出门体验：电影、演出、按摩或线下活动`

#### Q2（多选 0–2 项，带「继续 / Next」按钮 · 唯一硬避雷）
- **EN**: *"Any gift curses Elf Security should block? (Pick up to 2, or None):"*
- **ZH**：*「有哪些你最怕收到的『圣诞踩雷礼物』？（最多选 2 项，也可直接选无避雷）：」*
  - `no_exclude` — EN: `No hard passes—surprise me!` / ZH: `没有特别避雷，走心就行`
  - `no_clutter` — EN: `Decorative trinkets & mugs that collect dust` / ZH: `占地方吃灰的纯摆件 / 马克杯`
  - `no_scent` — EN: `Strong scents, candles, or skincare` / ZH: `香薰、香水或护肤品（挑味道/肤质）`
  - `no_sweet` — EN: `Sugary snacks, alcohol, or caffeine` / ZH: `高糖零食、酒类或含咖啡因饮品`
  - `no_wearable` — EN: `Clothes or anything needing my size` / ZH: `衣服鞋帽或需要猜尺码的东西`
  - `no_generic_gc` — EN: `Generic cash-style gift cards (niche hobby passes OK)` / ZH: `敷衍的通用商超/现金卡（垂类兴趣会员除外）`

#### Q3（单选，点选即走 · 交付偏好加权，不轻易卡死目录）
- **EN**: *"Instant digital treats, local experiences, or physical gifts?"*
- **ZH**：*「电子权益、线下体验，还是实体礼物？」*
  - `prefer_instant` — EN: `Prefer instant digital / memberships` / ZH: `偏爱电子权益 / 会员 / 即时礼卡`
  - `prefer_experience` — EN: `Prefer experiences (movies, dining, spa)` / ZH: `偏爱线下体验（电影、美食、按摩）`
  - `prefer_physical` — EN: `Prefer a real physical gift` / ZH: `偏爱实体礼物（当天自提/闪送也行）`
  - `any_good` — EN: `Open to anything thoughtful` / ZH: `实体电子体验都行，走心就好`

#### Q4（单选，点选即走 · 纯卡包趣味梗）
- **EN**: *"Final Boss check: What's your secret holiday superpower?"*
- **ZH**：*「终极安检：你在圣诞季的隐藏超能力是什么？」*
  - `last_minute` — EN: `Wrapping gifts 10 minutes before the party` / ZH: `聚会前十分钟才手忙脚乱包礼物`
  - `meme_lord` — EN: `Turning every group chat into chaos` / ZH: `把正经聚会群聊带偏成抽象现场`
  - `cozy_gremlin` — EN: `Hibernating until January 2nd` / ZH: `一入冬自动进入冬眠待机模式`
  - `santa_boss` — EN: `Secretly keeping everyone's holiday together` / ZH: `嘴上嫌麻烦，暗中兜底全场的圣诞大管家`

### Step D：收礼人开卡完成页（含「立即删除」入口）
- 展示像素闪卡静态 `<img src="...">`（微信可直接长按存图）+ 轻量屏幕高光切换。
- 若本局选择了「帮 TA 挑礼物」，底部明确提供按钮：**`Delete My Shared Clues` / `撤回并删除我共享的挑礼线索`**（点击后服务端即刻软删/硬删建议记录，送礼人结果页同步变为已删除态）。

---

## 3. 送礼人私密结果页状态文案（与纯玩隐私完全一致）

1. **等待中（Pending）**：
   - EN: `Waiting for your friend to opt in and rip their ElfPack… Refresh later.`
   - ZH: `等待对方拆开卡包并选择共享挑礼线索中……稍后刷新本页查看。`
   - > **隐私一致铁律**：收礼人若选「纯撕卡玩玩」，服务端**不写入任何状态变更**，送礼人结果页保持「等待中」，绝不暴露对方拒绝了共享。
2. **结果就绪（Ready · 支持 0–3 条）**：
   - **1–3 条命中**：每张推荐卡展示：商品名 + 可买参考区间价 + 交付标签（`Instant Digital` / `Same-Day Pickup · Check Local Stock` / `Voucher · Check Slot`）+ 推荐理由 + 避雷提醒 + 两个按钮：**「去商家核价/库存 / Check Merchant」**（外链）与 **「就选这个 / Pick This One」**（记录真实选中事件）。
   - **0 条命中（诚实空集 + 自救按钮）**：明确告知冲突原因（例如「当前预算与避雷组合下，暂无满足 24h 到手的商品」），允许送礼人直接在当前结果页**一键放宽最迟日期或预算区间**重新匹配（无需重新发卡包给收礼人）。
   - 底部注明：`Matched by ElfPack Catalog Engine · Prices & availability change—verify on merchant page.`
3. **已过期或已被收礼人删除（Expired / Deleted）**：
   - EN: `This gift report has expired or was deleted by the recipient.`
   - ZH: `该挑礼报告已过期，或已被收礼人主动删除。`

---

## 4. 静态 PNG 完整冻结词表（供字体子集裁剪与 `cmap` 校验）

> **铁律**：静态 PNG 中渲染的**每一个字符**（顶栏、编号、稀有度、角色名、标签、4 维属性名、全部 16 条评语、底部印章、数字与标点）都必须从本节清单自动抽取生成中文字体子集，并跑脚本校验 `cmap` 覆盖率 100%。

- **固定界面词**：`NO. // 2026 ELFPACK.GG 1ST ED. HOLO COAL 圣诞限定 像素卡 长按存图 绝不泄露预算`
- **稀有度（5 档）**：`N 普通` / `SR 闪耀` / `SSR 传奇` / `UR 典藏` / `NAUGHTY 捣蛋精灵`
- **4 维属性**：`暖意 WARMTH` / `整活 CHAOS` / `品位 TASTE` / `欧气 LUCK`
- **8 个像素角色原型 + 短标签 + 完整 16 条固定评语**：
  1. `Cozy Cocoa Wizard` / `冬日热可可法师`（`#暖冬派`）
     - 句 1：「一入冬自动开启壁炉结界，拒收吃灰摆件，一杯好咖啡就能收买。」
     - 句 2：「毛毯就是本体，圣诞夜只接受有温度、不费神的贴心好物。」
  2. `RGB Desk Elf` / `赛博桌面精灵`（`#桌搭控`）
     - 句 1：「凌晨两点还在调桌面灯效，内心用参数表给每件礼物打分。」
     - 句 2：「拒绝无用装饰，实用顺手的小装备比任何仪式感都管用。」
  3. `Chaos Gingerbread` / `抽象姜饼战神`（`#整活王`）
     - 句 1：「聚会前九分钟才找包装纸，却总能把整场圣诞局带偏成名场面。」
     - 句 2：「一本正经的礼物太无聊，越有梗越能点燃全场气氛。」
  4. `Midnight Gift Ninja` / `压哨包礼忍者`（`#极限派`）
     - 句 1：「永远卡在截止前一小时完成任务，偏爱即买即用的干脆体验。」
     - 句 2：「效率拉满不拖泥带水，电子权益和当日达就是最佳拍档。」
  5. `Snack Hoarder Yeti` / `零食囤货雪怪`（`#美食控`）
     - 句 1：「对好吃好喝雷达全开，避开雷区口味就能直接封神。」
     - 句 2：「冬天最好的安慰不是大道理，是一份挑得准的风味犒劳。」
  6. `Cinema Snow Fox` / `冬夜影院雪狐`（`#体验派`）
     - 句 1：「比起囤实物，更爱把圣诞预算换成一场难忘的电影或演出。」
     - 句 2：「收藏回忆不收藏杂物，一张好体验券就能开心整个冬天。」
  7. `Hibernate Penguin` / `冬眠待机企鹅`（`#充电中`）
     - 句 1：「表面安静待机，实际对舒适度和松弛感有着极高标准。」
     - 句 2：「别送花里胡哨的麻烦，帮我舒服躺平就是今年最佳礼物。」
  8. `North Pole Boss` / `北极兜底大管家`（`#靠谱王`）
     - 句 1：「嘴上说着好麻烦，暗中早就把全场的安排都稳稳兜住。」
     - 句 2：「平时总在照顾别人，今年圣诞轮到一份真正省心的犒赏。」
