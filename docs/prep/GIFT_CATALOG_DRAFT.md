# ElfPack 临期可买礼物目录（v3 · 2026-12-08 核价定稿）

> 核验说明：
> - 美国主力市场 23 款 SKU 已于 **2026-12-08** 通过官方礼卡页与零售商页面逐项核对真实面额、区间价与交付限制；
> - 中国大陆 16 款 SKU 保留作为熟人局种子目录（价格区间供参考，12/13 开赛上线前按京东小时达/官方直赠页复核）；
> - 所有 `local_pickup` 与 `experience_voucher` 均在前端结果卡标注「需核查当地库存/场次」并提供商家外链。

---

## 1. 硬筛与排序规则（与 `MVP_ARCHITECTURE_CONTRACT.md` 严格一致）

- **硬筛（Hard Filter）**：
  1. `market` 严格匹配（`US` / `CN`）；
  2. `budgetTier` 匹配半开区间（US: `<30` / `30-59` / `60-119` / `120+`；CN: `<100` / `100-249` / `250-499` / `500+`）；
  3. `excludeFlags` 与收礼人 Q2 所选避雷交集为空（选 `no_exclude` 不剔除）；
  4. 当送礼人选 `Within 24h` 时，仅放行 `canObtainWithin24h: true`。
- **排序加权（Soft Boost）**：Q1 `vibeTags` 命中加权 + Q3 交付形态加权（不硬筛，杜绝空集）。结果页支持 0–3 条诚实输出。

---

## 2. 美国主力市场目录（US · 23 款已核价可转赠 SKU · 核验日 2026-12-08）

### A. Under $30 (`< $30`)
1. **Bookshop.org Digital Gift Card ($25)** | `$25` | `instant_digital` | `play_craft`, `cozy_home` | 避雷：`[]` | 购买：`bookshop.org/gift_cards` | *注：邮件秒发且永不过期，仅限购买实体书（不支持电子书）*
2. **Blue Bottle Coffee eGift Card ($25)** | `$25` | `instant_digital` | `food_treat`, `cozy_home` | 避雷：`[no_sweet]`（含咖啡因） | 购买：`bluebottlecoffee.com` | *官方固定面额含 `$10/$25/$50/$100`*
3. **Steam Digital Gift Card ($20)** | `$20` | `instant_digital` | `play_craft`, `tech_desk` | 避雷：`[]` | 购买：`store.steampowered.com/digitalgiftcards`
4. **AMC Theatres eGift Card ($25)** | `$25` | `experience_voucher`（需查场次） | `out_exp`, `play_craft` | 避雷：`[]` | 购买：`amctheatres.com/gift-cards` | *官方支持 `$10–$100` 固定/自定义面额*
5. **Anker 30W Nano 3 Compact GaN Charger** | `$16–$22`（Best Buy 核价 `$15.99`） | `local_pickup`（需查库存） | `tech_desk` | 避雷：`[]` | 购买：`bestbuy.com`
6. **Apple AirTag (1-Pack)** | `$23–$29`（官方 `$29`，Best Buy 常促销 `$23`） | `local_pickup`（需查库存） | `tech_desk`, `out_exp` | 避雷：`[]` | 购买：`bestbuy.com` / `apple.com`
7. **LEGO Botanicals Mini Orchid (Set 10343)** | `$29.99`（官方 MSRP） | `local_pickup`（需查库存） | `play_craft`, `cozy_home` | 避雷：`[no_clutter]` | 购买：`target.com`
8. **Audible 1-Month Gift Membership ($15)** | `$15`（官方价，不自动续费） | `instant_digital` | `play_craft`, `cozy_home` | 避雷：`[]` | 购买：`audible.com/ep/giftcenter`

### B. `$30–$59`
9. **Audible 3-Month Gift Membership ($45)** | `$45`（官方 3 credits，不自动续费） | `instant_digital` | `play_craft`, `cozy_home` | 避雷：`[]` | 购买：`audible.com/ep/giftcenter`
10. **NYT Games / Cooking 1-Year Gift Subscription** | `$40–$55`（单品年付礼卡/官网套装） | `instant_digital` | `play_craft`, `food_treat` | 避雷：`[]` | 购买：`nytimes.com/subscription/gift`
11. **Nintendo eShop / PlayStation Store Digital Card ($50)** | `$50` | `instant_digital` | `play_craft`, `tech_desk` | 避雷：`[]` | 购买：`bestbuy.com`（Instant Digital）
12. **ClassPass Digital Gift Card ($50)** | `$50`（支持 `$25/$50/$100` 及自定义） | `experience_voucher`（需查场次） | `out_exp` | 避雷：`[]` | 购买：`classpass.com/gifts`
13. **OpenTable Digital Dining Gift Card ($50)** | `$50`（官方固定面额 `$25/$50/$75/$100/$200`） | `experience_voucher`（需查订位） | `food_treat`, `out_exp` | 避雷：`[]` | 购买：`gifts.opentable.com`
14. **Fellow Carter Move Mug 16oz** | `$30–$35`（官方 `$29.95–$35`） | `local_pickup`（需查库存） | `cozy_home`, `food_treat`, `tech_desk` | 避雷：`[no_clutter]` | 购买：`rei.com` / `fellowproducts.com`
15. **L'Occitane Shea Butter Hand Cream Trio** | `$30–$36`（官方 `$30` 起） | `local_pickup`（需查门店库存） | `cozy_home` | 避雷：`[no_scent]` | 购买：`loccitane.com` / `sephora.com`

### C. `$60–$119`
16. **Audible 6-Month Gift Membership ($90)** | `$90`（官方 6 credits，不自动续费） | `instant_digital` | `play_craft`, `cozy_home` | 避雷：`[]` | 购买：`audible.com/ep/giftcenter`
17. **Apple / Steam / PlayStation Instant Digital Credit ($75–$100)** | `$75–$100` | `instant_digital` | `play_craft`, `tech_desk` | 避雷：`[]` | 购买：`apple.com/shop/gift-cards`
18. **SpaFinder Wellness Digital Gift Card ($100)** | `$100`（官方支持 `$10–$500` 自定义） | `experience_voucher`（需查预约） | `out_exp`, `cozy_home` | 避雷：`[no_scent]` | 购买：`spafinder.com`
19. **TodayTix Digital Gift Card ($100)** | `$100`（官方支持 `$10–$500` 自定义） | `experience_voucher`（需查场次） | `out_exp`, `play_craft` | 避雷：`[]` | 购买：`todaytix.com`
20. **Logitech MX Anywhere 3S Wireless Mouse** | `$70–$80`（官方 MSRP `$79.99`） | `local_pickup`（需查库存） | `tech_desk` | 避雷：`[]` | 购买：`bestbuy.com`

### D. `$120+`
21. **Audible 12-Month Gift Membership ($150)** | `$150`（官方 12 credits，不自动续费） | `instant_digital` | `play_craft`, `cozy_home` | 避雷：`[]` | 购买：`audible.com/ep/giftcenter`
22. **Apple AirPods 4 with Active Noise Cancellation** | `$179`（Apple 官方 MSRP） | `local_pickup`（需查库存） | `tech_desk`, `play_craft` | 避雷：`[]` | 购买：`apple.com` / `bestbuy.com`
23. **TodayTix Show Pair ($150) or OpenTable Dining ($200) eGift Card** | `$150–$200`（TodayTix 自定义 `$150` / OpenTable 固定 `$200`） | `experience_voucher`（需查场次/订位） | `out_exp`, `food_treat` | 避雷：`[]` | 购买：`todaytix.com` / `gifts.opentable.com`

---

## 3. 中国大陆熟人局目录（CN · 16 款单品 SKU，开赛前复核实时价）

### A. `< ¥100`
1. **B站大会员季卡 / 微信读书季卡（微信好友直赠）** | `¥60–¥78` | `instant_digital` | `play_craft`, `cozy_home` | 避雷：`[]`
2. **瑞幸 / Manner 电子咖啡礼品卡（¥60–¥88）** | `¥60–¥88` | `instant_digital` | `food_treat`, `cozy_home` | 避雷：`[no_sweet]`
3. **淘票票 / 猫眼 双人电影电子通兑券** | `¥78–¥98` | `experience_voucher`（需查场次） | `out_exp`, `play_craft` | 避雷：`[]`
4. **酷态科 30W–45W 迷你氮化镓快充头（京东小时达/自提）** | `¥59–¥89` | `local_pickup`（需查库存） | `tech_desk` | 避雷：`[]`
5. **盒马 / 山姆 无糖混合坚果或咸口酥饼礼盒（小时达）** | `¥68–¥98` | `local_pickup`（需查库存） | `food_treat`, `cozy_home` | 避雷：`[]`

### B. `¥100–¥249`
6. **Steam 国区电子充值卡（¥100 / ¥150）** | `¥100–¥150` | `instant_digital` | `play_craft`, `tech_desk` | 避雷：`[]`
7. **QQ音乐 / 网易云音乐 / B站大会员年卡（直赠）** | `¥118–¥168` | `instant_digital` | `play_craft`, `cozy_home` | 避雷：`[]`
8. **美团 / 大众点评 肩颈理疗或足道单人电子券（¥150–¥228）** | `¥150–¥228` | `experience_voucher`（需查预约） | `out_exp`, `cozy_home` | 避雷：`[no_scent]`
9. **三顿半精品冻干咖啡礼盒（京东小时达/盒马）** | `¥129–¥199` | `local_pickup`（需查库存） | `food_treat`, `cozy_home` | 避雷：`[no_sweet]`
10. **酷态科 10 号迷你磁吸充电宝（京东小时达）** | `¥149–¥219` | `local_pickup`（需查库存） | `tech_desk` | 避雷：`[]`

### C. `¥250–¥499`
11. **Steam 国区电子充值卡（¥300）** | `¥300` | `instant_digital` | `play_craft`, `tech_desk` | 避雷：`[]`
12. **大麦 / 摩天轮 脱口秀或 Livehouse 双人电子票面额券** | `¥280–¥460` | `experience_voucher`（需查场次） | `out_exp`, `play_craft` | 避雷：`[]`
13. **罗技 MX Anywhere 3S 无线鼠标（京东小时达）** | `¥349–¥449` | `local_pickup`（需查库存） | `tech_desk` | 避雷：`[]`
14. **观夏护手霜 / 香挂礼盒（门店闪送）** | `¥260–¥398` | `local_pickup`（需查库存） | `cozy_home` | 避雷：`[no_scent]`

### D. `¥500+`
15. **Apple Store 电子礼品卡（¥500）** | `¥500` | `instant_digital` | `tech_desk`, `play_craft` | 避雷：`[]`
16. **高端 SPA / 双人星级餐厅自助或 Bistro 电子礼券（美团/携程）** | `¥520–¥880` | `experience_voucher`（需查预约） | `food_treat`, `out_exp`, `cozy_home` | 避雷：`[]`

---

## 4. 赛前单变量盲测规范（12/10–12/11）
- **唯一变量**：对照组 A 与实验组 B 共用同一目录、市场/预算/日期硬筛与本地规则匹配引擎；仅 B 组额外注入收礼人 Q1–Q3 偏好与避雷标签。
- **双指标**：① 是否能在最迟用礼日前买到；② 送礼人匿名盲选更愿下单哪一组及理由。
- 如实记录分子、分母与失败例，用于 `/evidence`。
