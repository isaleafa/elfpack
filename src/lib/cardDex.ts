import type { CardSeed, Rarity, RecipientAnswers, VibeTag } from "./types";
import type {
  AccessoryId,
  ArchetypeId,
  ComposedVisual,
  PaletteVariantId,
  SceneBgId,
} from "@/components/pixelArt";

export interface DexCardDefinition {
  id: number; // 1..100
  cardNo: string; // "NO. 001 // 2026"
  rarity: Rarity;
  nameEn: string;
  nameZh: string;
  tagEn: string;
  tagZh: string;
  quoteEn: string;
  quoteZh: string;
  vibe: VibeTag;
  visual: ComposedVisual;
  stats: {
    warm: number;
    chaos: number;
    taste: number;
    luck: number;
  };
}

type RawCardTuple = [
  id: number,
  rarity: Rarity,
  archetype: ArchetypeId,
  palette: PaletteVariantId,
  accessory: AccessoryId,
  scene: SceneBgId,
  vibe: VibeTag,
  nameEn: string,
  nameZh: string,
  tagEn: string,
  tagZh: string,
  quoteEn: string,
  quoteZh: string,
  stats: [number, number, number, number]
];

// 100 unique, handcrafted 2026 Holiday Cards (33 N / 28 SR / 18 SSR / 8 UR / 13 NAUGHTY)
// Rarities are intentionally interleaved across #001-#100 so locked "?" slots never leak rarity!
const RAW_DEX: RawCardTuple[] = [
  [1,"UR","rgb","cyber","crown","synth_grid","tech_desk","RGB Desk Elf","赛博桌面精灵","#TECH","#桌搭控","Upgrades cables at 2 AM and grades every holiday gift on a secret spec sheet.","凌晨两点还在调桌面灯效，内心用参数表给每件礼物打分。",[5,6,8,8]],
  [2,"N","cocoa","classic","none","fireplace","cozy_home","Warm Mug Apprentice","热杯见习精灵","#COZY","#暖冬派","Believes any December problem is 80% solved by one extra marshmallow.","坚信十二月八成的烦恼，多加一颗棉花糖就能解决。",[7,2,5,5]],
  [3,"SR","fox","classic","star","candy_hall","out_exp","Cinema Snow Fox","冬夜影院雪狐","#FILM","#体验派","Would trade ten shelf trinkets for one unforgettable midnight IMAX ticket.","愿用十个吃灰摆件，换一场难忘的冬夜首映场。",[5,4,7,6]],
  [4,"N","snowman","classic","snowcap","night_snow","cozy_home","Frontyard Frosty","院子雪人守卫","#SNOW","#慢生活","Stands politely in the cold pretending not to notice the carrot nose.","在雪地里礼貌值班，假装没注意到胡萝卜鼻子歪了。",[6,3,4,5]],
  [5,"SSR","ninja","obsidian","star","night_snow","tech_desk","Midnight Gift Ninja","压哨包礼忍者","#CLUTCH","#极限派","Finishes wrapping with 90 seconds to spare and still nails the ribbon bow.","永远卡在截止前九十秒完工，蝴蝶结却系得最工整。",[5,6,7,7]],
  [6,"N","yeti","classic","none","aurora_sky","food_treat","Cookie Crumble Yeti","饼干碎屑雪怪","#SNACK","#美食控","Claims to be on a winter diet while guarding three tins of butter cookies.","嘴上喊着冬日轻断食，怀里死守三罐黄油曲奇。",[6,4,5,5]],
  [7,"NAUGHTY","naughty","crimson","shades","coal_vault","play_craft","DeepSeek Rice-Bowl Maid","DeepSeek 干饭鲸鱼娘","#DEEPSEEK","#干饭鲸娘","Finishes a steaming mountain of white rice first, then DeepThinks your holiday wishlist for 42 seconds.","先干完这碗热腾腾的白米饭，再去深度思考平安夜送什么礼物！",[8,8,7,8]],
  [8,"SR","penguin","aurora","snowcap","night_snow","cozy_home","Hibernate Penguin","冬眠待机企鹅","#CHILL","#充电中","Quietly in low-power mode while holding gold-medal standards for comfort.","表面安静待机，实际对舒适度和松弛感要求极高。",[7,2,7,6]],
  [9,"N","reindeer","classic","none","aurora_sky","out_exp","Red-Nose Rookie","红鼻实习驯鹿","#DASH","#行动派","Still memorizing chimney shortcuts but brings 200% holiday cardio.","还在背烟囱近路地图，但圣诞奔跑热情永远拉满。",[6,4,5,5]],
  [10,"SSR","dragon","crimson","crown","fireplace","cozy_home","Hearthfire Hatchling","壁炉暖冬小龙","#WARM","#热源体","Toasts chestnuts by accident and doubles as an eco-friendly space heater.","打个喷嚏就烤熟一盘板栗，堪称人形冬日小暖炉。",[8,5,7,7]],
  [11,"N","cat","classic","none","fireplace","play_craft","Ornament Batting Cat","拍球圣诞橘猫","#PAWS","#反骨喵","Treats every shiny glass bauble on the lower branch as a personal challenge.","把圣诞树下层每一颗亮晶晶挂球都当成毕生宿敌。",[5,6,5,5]],
  [12,"SR","boss","classic","crown","fireplace","food_treat","North Pole Boss","北极兜底大管家","#MVP","#靠谱王","Says holiday planning is exhausting while secretly keeping the whole crew fed.","嘴上说着好麻烦，暗中早就把全场安排稳稳兜住。",[7,3,7,6]],
  [13,"NAUGHTY","rgb","forest","none","synth_grid","tech_desk","Claude Sunburst Heiress","Claude 太阳花大小姐","#CLAUDE","#高雅大小姐","Refactors your entire holiday plan with noble poise—quietly wistful beneath the winter snowfall.","端庄克制地替你重构了整棵圣诞树，眉眼微垂间藏着一丝怕被限额的落寞。",[7,6,8,8]],
  [14,"SSR","cocoa","caramel","halo","fireplace","food_treat","Fireside Cocoa Sage","壁炉热可可贤者","#COCOA","#热饮王","Refuses to leave the blanket fortress until Jan 2nd—bribe with specialty beans.","一入冬自动开启壁炉结界，一杯精品手冲即可收买。",[8,3,8,7]],
  [15,"SR","fox","caramel","snowcap","night_snow","out_exp","Scarf Collector Fox","围巾收藏小狐","#STYLE","#穿搭控","Owns seven plaid scarves and insists every single one has a different mood.","衣柜躺着七条格纹围巾，坚称每条对应不同冬日心情。",[6,4,7,6]],
  [16,"SR","ninja","cyber","shades","synth_grid","tech_desk","Instant-Code Ronin","秒发兑换码浪人","#FAST","#效率党","Never loses to shipping cutoffs—deploys digital treats in 12 seconds flat.","从不输给快递截止日，十二秒精准空投电子好礼。",[4,5,7,6]],
  [17,"N","yeti","forest","snowcap","aurora_sky","food_treat","Matcha Snow Yeti","抹茶奶盖雪怪","#TEA","#茶饮派","Politely declines sugary candy canes in favor of ceremonial-grade matcha.","礼貌谢绝高糖拐杖糖，只认微苦回甘的宇治抹茶。",[6,2,6,5]],
  [18,"UR","dragon","aurora","halo","aurora_sky","out_exp","Aurora Frost Dragon","极光寒霜古龙","#MYTH","#极光主","Appears only when someone nails a truly thoughtful gift before Dec 24.","只在有人于平安夜前挑中走心好礼时现身的传说极光龙。",[7,4,8,8]],
  [19,"N","penguin","classic","none","night_snow","cozy_home","Slipper Slide Penguin","拖鞋滑行企鹅","#COZY","#宅家王","Glides across wooden floors in fleece socks like it's an Olympic sport.","穿毛绒袜在木地板丝滑漂移，自封客厅冬奥冠军。",[7,4,4,5]],
  [20,"SR","cat","candy","star","candy_hall","play_craft","Tinsel Heist Tabby","彩带大盗花猫","#LOOT","#淘气鬼","Vanishes behind the sofa with two meters of gold ribbon and zero regrets.","叼着两米金色丝带躲进沙发底，眼神写满理直气壮。",[5,7,6,6]],
  [21,"N","boss","caramel","none","fireplace","food_treat","Checklist Intern Elf","清单实习小管家","#PLAN","#细节控","Color-codes gift wrap by recipient relationship and keeps spare tape handy.","连包装纸都按关系色卡分类，口袋常备三卷备用胶带。",[6,2,6,5]],
  [22,"SSR","reindeer","obsidian","shades","night_snow","out_exp","Turbo Sleigh Reindeer","涡轮雪橇驯鹿","#TURBO","#疾风派","Installed twin jet thrusters on the sleigh just to beat holiday traffic.","给雪橇私装双涡轮推进器，专治圣诞前夕全城堵车。",[5,6,7,8]],
  [23,"N","snowman","aurora","none","aurora_sky","cozy_home","Mint Frost Snowman","薄荷霜糖雪人","#FRESH","#清爽派","Smells faintly like peppermint and never complains about freezing drafts.","自带清爽薄荷气息，从不抱怨空调暖气开得不够足。",[6,2,5,5]],
  [24,"NAUGHTY","cat","crimson","crown","coal_vault","play_craft","ChatGPT Frost Dragoness","ChatGPT 银白龙女","#CHATGPT","#高冷龙女","Snow-white horns, silver wings, zero smile—yet calmly answers every midnight holiday question.","银角白翼、面无表情、绝不迎合——但你开口问什么她都能淡定兜底。",[6,7,8,8]],
  [25,"SR","rgb","aurora","star","synth_grid","tech_desk","Keycap Alchemist","机械键帽炼金师","#KEEB","#外设党","Spent four hours lubing switches just to type 'Merry Christmas' with thock.","花四小时精润轴体，只为敲出一声丝滑的圣诞快乐。",[4,4,8,6]],
  [26,"N","cocoa","candy","none","candy_hall","food_treat","Peppermint Barista","薄荷摩卡咖啡师","#CAFE","#咖啡魂","Draws lopsided pixel reindeer in oat-milk foam with tremendous pride.","用燕麦奶泡拉出歪脖子驯鹿，自己先拍照发了三条。",[7,3,6,5]],
  [27,"SSR","fox","aurora","halo","aurora_sky","out_exp","Starlight Ticket Fox","星光演出票雪狐","#LIVE","#现场控","Always knows the one indie concert or comedy night nobody else found.","总能挖到全城最宝藏的脱口秀或小众演出前排票。",[6,4,8,7]],
  [28,"NAUGHTY","ninja","classic","none","night_snow","play_craft","Gemini Starlight Neko","Gemini 异瞳星芒猫娘","#GEMINI","#异瞳猫娘","Ruby-pink and amber-gold heterochromia—purring softly while holding an entire glowing starfield.","左眼玫红右眼琥珀金，甩着猫耳把整片冬夜星河和圣诞彩灯都吞进上下文。",[8,7,8,8]],
  [29,"SR","yeti","caramel","star","fireplace","food_treat","Roast Chestnut Yeti","糖炒栗子大雪怪","#WARM","#吃货魂","Follows the scent of roasted chestnuts across three city blocks in winter.","闻着街头糖炒栗子香，能一口气跨过三个冬日街区。",[7,3,7,6]],
  [30,"N","dragon","forest","none","aurora_sky","play_craft","Pinecone Pocket Drake","松果口袋小龙","#MINI","#自然派","Collects shiny pinecones and trades them for audiobooks and board games.","爱收集对称松果，也愿意拿它们换一本好有声书。",[6,3,5,5]],
  [31,"UR","boss","obsidian","crown","fireplace","cozy_home","Grand Elf Architect","北极总设计师","#LEGEND","#天花板","Engineered the entire North Pole logistics grid and still remembers your size.","亲手设计北极物流调度网，却从不靠猜尺码送雷品。",[8,4,8,8]],
  [32,"N","penguin","forest","none","night_snow","play_craft","Lo-Fi Study Penguin","白噪音学习企鹅","#LOFI","#松弛感","Leaves rain sounds on for 6 hours straight while reading under a lamp.","暖光台灯配六小时落雪白噪音，翻书就能度过周末。",[6,2,6,5]],
  [33,"SR","snowman","candy","shades","candy_hall","out_exp","Disco Igloo Snowman","迪斯科冰屋雪人","#VIBE","#派对魂","Turned a quiet snow fort into the warmest holiday karaoke booth in town.","把安静冰屋改造成全城最暖的圣诞复古歌厅。",[6,6,6,6]],
  [34,"SR","reindeer","caramel","star","fireplace","food_treat","Ginger Latte Deer","姜饼拿铁小鹿","#LATTE","#暖饮控","Orders extra cinnamon every December and never touches iced drinks.","十二月必点双倍肉桂热拿铁，坚决抵制一切冰美式。",[7,3,7,6]],
  [35,"SSR","rgb","obsidian","halo","synth_grid","tech_desk","Zero-Latency Sprite","零延迟帧率精灵","#60FPS","#极客派","Measures holiday cheer in refresh rates and hates bloated gift packaging.","用帧率衡量节日幸福感，最爱极简利落的硬核装备。",[5,5,8,7]],
  [36,"N","cat","caramel","none","fireplace","cozy_home","Radiator Loaf Cat","暖气片面包猫","#LOAF","#躺平喵","Occupies 100% of the warmest rug spot from November 15 to March 1.","从十一月中旬占领地暖最热瓷砖，直到次年三月。",[8,2,5,5]],
  [37,"SR","cocoa","obsidian","shades","fireplace","food_treat","Espresso Midnight Mage","午夜浓缩大法师","#BEAN","#重度咖","Brews single-origin pour-over at 11 PM just to test a new holiday roast.","深夜十一点手冲单一产地圣诞豆，越醇厚越清醒。",[6,4,8,6]],
  [38,"N","fox","forest","none","aurora_sky","out_exp","Trailhead Snow Fox","雪径徒步小狐","#HIKE","#户外党","Packs a thermos and calls a 5°C forest walk 'peak holiday relaxation'.","背着保温杯走五度林间雪道，称之为顶级圣诞放松。",[6,3,6,5]],
  [39,"NAUGHTY","reindeer","crimson","shades","coal_vault","out_exp","Grok X-Axe Imp","Grok 巨斧小恶魔","#GROK","#巨斧雌小鬼","Wields a towering X-bladed gothic battle axe with a fanged smirk—roasting every boring gift in sight.","扛着比人还高的对称大「X」巨斧露虎牙嘲笑：杂鱼圣诞老人，礼单就这？",[5,8,8,8]],
  [40,"N","ninja","forest","none","aurora_sky","tech_desk","Pocket Gadget Ninja","随身小件忍者","#EDC","#实用主义","Carries a GaN charger, AirTag, and folding knife like a holiday Batman.","随身氮化镓快充配追踪器，堪称节日版实用主义蝙蝠侠。",[4,3,7,5]],
  [41,"SSR","yeti","aurora","crown","aurora_sky","food_treat","Glacier Brunch Yeti","冰川早午餐雪怪","#FEAST","#享乐派","Books the coziest Sunday brunch table three weeks ahead without telling anyone.","提前三周订好全城最难约的冬日早午餐，悄悄请客。",[7,3,8,7]],
  [42,"SSR","cocoa","classic","star","fireplace","cozy_home","Cozy Cocoa Wizard","冬日热可可法师","#COZY","#暖冬派","Blanket mode permanent. Only accepts warm, zero-clutter comfort upgrades.","毛毯就是本体，圣诞夜只接受有温度、不费神的贴心好物。",[8,3,7,7]],
  [43,"NAUGHTY","boss","forest","none","fireplace","cozy_home","Qwen Starlight Fairy","Qwen 千问仙子","#QWEN","#开源仙子","Periwinkle braid and flowing neo-Chinese cloak—gracefully handing out open-weight holiday cheer.","蓝紫长辫配新中式广袖披风，雪夜里笑吟吟递来一份免费开源的圣诞大礼包。",[8,6,8,8]],
  [44,"SR","penguin","cyber","shades","synth_grid","play_craft","Arcade Speed Penguin","街机速通企鹅","#8BIT","#游戏党","Beats retro platformers on one coin while wrapped in a holiday quilt.","裹着圣诞格子被一币通关复古横版游戏，稳如老狗。",[5,5,7,6]],
  [45,"N","dragon","caramel","none","fireplace","food_treat","Toasted Marshmallow Drake","烤棉花糖小龙","#SWEET","#甜品控","Hovers gently over hot cocoa mugs to deliver the exact golden-brown crust.","精准控火悬浮在可可杯上方，只烤出完美焦糖脆皮。",[7,4,5,5]],
  [46,"SR","fox","cyber","shades","synth_grid","play_craft","Synthwave Cinema Fox","蒸汽波影迷雪狐","#RETRO","#复古控","Rates movies by how good the neon opening credits look in the dark.","评价电影先看复古片头霓虹质感，审美雷达永不掉线。",[5,5,8,6]],
  [47,"N","snowman","forest","none","night_snow","cozy_home","Pine-Scarf Snowman","松针围巾雪人","#CALM","#佛系派","Brings peaceful forest energy to chaotic holiday family dinners.","在热闹喧嚣的圣诞聚餐里自带一片安静松林结界。",[7,2,5,5]],
  [48,"UR","cat","obsidian","crown","candy_hall","cozy_home","Velvet Emperor Cat","黑金丝绒圣诞猫皇","#ROYAL","#主子驾到","Accepts tribute only in luxury blankets, warm sunbeams, and zero cheap mugs.","只接受顶级羊绒毯与冬日暖阳进贡，廉价杯子一律打回。",[7,5,8,8]],
  [49,"N","rgb","classic","none","synth_grid","tech_desk","Pixel Clock Elf","像素时钟小精灵","#DESK","#桌面控","Syncs desk LEDs to snowfall outside and celebrates every finished winter checklist.","把桌面像素时钟同步窗外雪况，每划掉一条圣诞待办就撒花。",[5,3,6,5]],
  [50,"SSR","penguin","obsidian","halo","night_snow","cozy_home","Solstice Zen Penguin","冬至禅意企鹅","#ZEN","#松弛王","Turned doing nothing on December 25th into an enviable luxury lifestyle.","把圣诞节安心躺平这件事，活成了人人羡慕的高级享受。",[8,2,8,7]],
  [51,"N","yeti","candy","none","candy_hall","food_treat","Berry Waffle Yeti","莓果华夫雪怪","#YUM","#甜香派","Measures winter weekends strictly by waffle crispness and syrup ratio.","用华夫饼脆度与枫糖比例衡量整个冬天的幸福指数。",[7,3,5,5]],
  [52,"SR","ninja","crimson","star","night_snow","tech_desk","Same-Day Pickup Ace","当日自提王牌忍者","#PICKUP","#救急神","Knows which Best Buy aisle still has stock at 7:45 PM on Christmas Eve.","平安夜晚上七点四十五，依然精准锁定哪家店还有现货。",[5,6,7,6]],
  [53,"N","reindeer","aurora","none","aurora_sky","out_exp","Compass Bell Reindeer","指南铃铛驯鹿","#ROAM","#探索者","Never needs GPS—follows good food smells and twinkling street lights.","从不开导航，循着街角灯火与食物香气总能走到宝藏店。",[6,3,5,5]],
  [54,"NAUGHTY","boss","crimson","shades","coal_vault","play_craft","Kimi Moonlit Flutist","Kimi 月影笛姬","#KIMI","#长文笛姬","Plays a silver flute under the crescent moon while effortlessly recalling your 200k-word wishlist.","雪夜横吹一曲银笛，一口气记住你从去年写到今年的超长圣诞愿望清单。",[7,6,8,8]],
  [55,"N","cocoa","forest","none","aurora_sky","cozy_home","Chamomile Cabin Elf","洋甘菊木屋精灵","#SLEEP","#养生派","Swaps late-night caffeine for herbal tea and actually sleeps 8 hours.","果断戒掉深夜咖啡因，喝着热花草茶稳睡满八小时。",[7,2,6,5]],
  [56,"SR","dragon","cyber","shades","synth_grid","tech_desk","Neon Firewall Dragon","霓虹防火墙小龙","#GUARD","#避雷盾","Guards your holiday wishlist from boring impulse buys like a laser-eyed bouncer.","用霓虹护盾精准拦截所有华而不实的踩雷礼物，安全感拉满。",[5,5,8,6]],
  [57,"NAUGHTY","cat","aurora","none","night_snow","cozy_home","Doubao Red-Scarf Auntie","豆包红围巾阿姨","#DOUBAO","#热心豆包","Steps out in her iconic bright-red scarf with a warm smile—ready to write every holiday card for you.","围着标志性大红围巾笑眯眯迎上来：孩子圣诞冷不冷，要不我帮你把贺卡写了？",[8,7,7,8]],
  [58,"SSR","snowman","obsidian","crown","night_snow","out_exp","Crystal Gala Snowman","水晶晚宴雪人王","#GALA","#仪式感","Dresses in crisp black-tie frost for every holiday dinner and theater show.","哪怕只是看场圣诞舞台剧，也要戴好最挺括的礼帽赴约。",[6,4,8,7]],
  [59,"SR","fox","candy","star","candy_hall","play_craft","Vinyl Lounge Fox","黑胶客厅小狐","#MUSIC","#音质党","Spins crackling jazz Christmas records while everyone argues over board games.","当大家为桌游争论不休时，淡定换上一张老派圣诞黑胶。",[6,4,7,6]],
  [60,"SR","boss","aurora","halo","aurora_sky","out_exp","Spa-Day Concierge","冬日水疗总管","#RELAX","#享乐控","Knows the secret to December sanity is a 60-minute shoulder massage voucher.","深谙年底保命秘诀：一张六十分钟肩颈理疗券胜过千言万语。",[8,2,7,6]],
  [61,"N","rgb","caramel","none","fireplace","tech_desk","Warm-LED Tinkerer","暖光桌搭工匠","#LAMP","#氛围党","Refuses harsh blue light—every monitor bar is dialed to 2700K candle glow.","拒绝刺眼冷蓝光，所有桌面灯带严格锁定 2700K 暖烛色温。",[7,2,7,5]],
  [62,"SSR","cat","cyber","star","synth_grid","play_craft","Pixel Cartridge Cat","卡带收藏赛博猫","#GAME","#怀旧党","Blows dust out of retro cartridges and still beats every boss first try.","对着复古卡带轻轻一吹，照样一遍无伤通关最终首领。",[5,6,8,7]],
  [63,"N","yeti","classic","snowcap","night_snow","cozy_home","Fleece Hoodie Yeti","抓绒卫衣雪怪","#SOFT","#保暖派","Lives in an oversized sherpa hoodie that doubles as a portable sleeping bag.","一件超大号羊羔绒卫衣穿整个冬天，堪称移动睡袋。",[8,2,5,5]],
  [64,"SSR","fox","obsidian","crown","night_snow","out_exp","Phantom Velvet Fox","暗夜丝绒怪盗狐","#ELITE","#审美巅峰","Steals the spotlight at every gift exchange with effortlessly cool picks.","每次交换礼物都靠毫不费力的好品位轻松夺走全场焦点。",[6,5,8,7]],
  [65,"N","ninja","caramel","none","fireplace","food_treat","Bento Treat Ninja","零食便当忍者","#BITE","#解馋派","Sneaks premium savory snacks into every meeting without making a sound.","能在安静会议室零声响分享顶级咸口坚果礼盒。",[6,4,6,5]],
  [66,"SR","reindeer","candy","star","candy_hall","play_craft","Jingle Arcade Deer","叮当街机驯鹿","#PLAY","#乐天派","Turns every gift unboxing into a rhythmic rhythm-game combo streak.","能把平平无奇的拆礼环节玩成连击不断的音乐节奏游戏。",[6,6,6,6]],
  [67,"N","penguin","caramel","none","fireplace","food_treat","Hotpot Buddy Penguin","冬日火锅搭子企鹅","#POT","#饭搭子","Drops everything within 5 minutes if someone texts 'hotpot tonight?'","只要群里蹦出「今晚火锅吗」，五分钟内全副武装出门。",[8,4,5,5]],
  [68,"NAUGHTY","naughty","crimson","crown","coal_vault","play_craft","Side-Eye Holiday Naiwa","惊鸿一瞥圣诞奶蛙","#SIDEEYE","#惊鸿一瞥","Stands deadpan in the snow giving you one solemn glance—silently judging your last-minute wishlist.","站在雪夜里冷漠斜睨屏幕前的你：今年圣诞你又准备了什么抽象节目？",[5,8,7,8]],
  [69,"N","snowman","caramel","none","fireplace","cozy_home","Sweater Weather Pal","毛衣季雪人搭档","#KNIT","#温暖牌","Braves living near a fireplace solely to admire everyone's ugly sweaters.","冒着融化风险守在壁炉边，只为点评全场圣诞丑毛衣。",[7,3,5,5]],
  [70,"SSR","boss","cyber","star","synth_grid","tech_desk","Cloud Sleigh Captain","云端雪橇指挥官","#CLOUD","#稳如山","Routes every holiday delivery through snowstorms on Dec 24 without missing a single stop.","平安夜暴风雪也能稳稳调度全场礼物，靠谱得像北极星。",[6,4,8,7]],
  [71,"NAUGHTY","cocoa","aurora","none","aurora_sky","cozy_home","MiniMax Beret Voice","MiniMax 贝雷声波娘","#MINIMAX","#声波少女","Cream beret, pink waveform badge, and warm coral curls—voicing your whole winter story in stereo.","歪戴奶白贝雷帽、挂着粉色声波工牌，一开口就把整条雪街变成温暖配音现场。",[8,6,8,8]],
  [72,"SR","yeti","obsidian","shades","night_snow","food_treat","Midnight Ramen Yeti","深夜拉面大雪怪","#NOODLE","#夜宵王","Knows the exact broth richness of every late-night ramen bar in a 10km radius.","方圆十公里每家深夜拉面的汤底浓淡都背得滚瓜烂熟。",[7,5,7,6]],
  [73,"N","fox","classic","snowcap","night_snow","play_craft","Bookshop Snow Fox","独立书店雪狐","#READ","#书虫派","Can happily spend three straight hours browsing paperbacks and indie zines.","能在独立书店安安静静泡一下午，对实体书情有独钟。",[6,2,7,5]],
  [74,"SSR","reindeer","aurora","halo","aurora_sky","out_exp","Polar Express Buck","极地特快领航鹿","#JOURNEY","#远行者","Turns ordinary winter weekends into cinematic mini-adventures.","总能把普通冬日周末过成电影感拉满的短途奇遇。",[7,4,7,8]],
  [75,"N","cat","forest","none","aurora_sky","cozy_home","Pine-Nap Kitten","松影午睡小猫","#NAP","#治愈派","Rates holiday hospitality purely by blanket softness and quiet corners.","衡量节日幸福的唯一标准：毯子够不够软、角落够不够静。",[7,2,5,5]],
  [76,"SR","rgb","candy","star","candy_hall","play_craft","Chiptune Synth Elf","芯片音乐合成精灵","#CHIP","#电音控","Composes 8-bit Jingle Bells remixes on a pocket synthesizer during flights.","在冬日航班上用掌上合成器编出最上头的八比特圣诞电音。",[5,6,7,6]],
  [77,"UR","naughty","obsidian","crown","coal_vault","play_craft","King of Plot Twists","反转之王姜饼皇","#TWIST","#脑洞王","Looks chaotic on the outside, yet somehow always gives the single best gift.","看着最不靠谱最爱整活，最后掏出的礼物却永远全场封神。",[6,8,8,8]],
  [78,"N","boss","candy","none","candy_hall","food_treat","Pastry Box Courier","点心盒急送精灵","#TREAT","#贴心派","Shows up to every gathering with warm croissants and zero small talk.","每次聚会都拎着温热烘焙礼盒准时出现，人狠话不多。",[7,3,6,5]],
  [79,"SR","penguin","candy","star","candy_hall","out_exp","Ice-Rink Waltz Penguin","滑冰华尔兹企鹅","#SKATE","#灵动派","Pulls off dramatic figure-eight spins and still catches the hot cider.","冰场优雅划出八字转圈，落地还能稳稳接住一杯热苹果汁。",[6,4,7,6]],
  [80,"SR","dragon","aurora","star","aurora_sky","play_craft","Crystal Dice Drake","水晶骰子小龙","#RPG","#桌游控","Collects translucent polyhedral dice and hosts marathon holiday campaigns.","珍藏一抽屉半透明多面骰，圣诞夜必开长线跑团局。",[6,5,7,6]],
  [81,"SSR","ninja","aurora","halo","aurora_sky","tech_desk","Whisper-Quiet Courier","踏雪无痕闪送忍","#STEALTH","#神速派","Delivers the exact wishlist pick before you even realize you hinted at it.","你刚随口提过半句偏好，他已经悄无声息送到门口。",[6,4,8,7]],
  [82,"NAUGHTY","snowman","cyber","none","synth_grid","tech_desk","MiMo Orange-Ear Bunny","MiMo 橙耳兔兔娘","#MIMO","#橙耳兔娘","Silver twin-tails and giant orange-white bunny ears—hopping into winter with sleek flagship energy.","银白双马尾配超大橙白机械兔耳，揣着性价比拉满的圣诞彩蛋闪电登场！",[7,7,8,8]],
  [83,"SR","cocoa","cyber","shades","synth_grid","food_treat","Cyber Roast Wizard","赛博烘焙大师","#ROAST","#精品控","Tracks pour-over bloom time to the millisecond with an OLED scale.","用电子秤精确到毫秒控制手冲闷蒸，风味从不翻车。",[6,4,8,6]],
  [84,"N","reindeer","forest","snowcap","night_snow","cozy_home","Log-Cabin Stag","原木小屋驯鹿","#CABIN","#木质调","Dreams of wool socks, crackling wood stoves, and zero calendar invites.","梦想标配：厚羊毛袜、噼啪木柴炉、以及清空的日程表。",[7,2,6,5]],
  [85,"SR","penguin","crimson","shades","night_snow","play_craft","Snowball Sniper","雪球狙击手企鹅","#SNIPE","#冷面笑匠","Maintains an innocent waddle right up until launching a pinpoint snowball.","摇摇摆摆装作人畜无害，下一秒精准雪球直击兜帽。",[5,7,6,6]],
  [86,"SR","cat","obsidian","halo","night_snow","cozy_home","Midnight Purr Oracle","午夜呼噜先知猫","#MYSTIC","#直觉王","Somehow knows which wrapped box contains snacks without touching it.","隔着三层包装纸也能一秒锁定哪盒里装着好吃的。",[7,4,7,6]],
  [87,"N","yeti","cyber","none","synth_grid","play_craft","Co-Op Couch Yeti","沙发联机大雪怪","#COOP","#开黑搭子","Always hands over the better controller and brings extra snacks for raid night.","永远把好手柄让给朋友，开黑夜顺手备齐双倍补给。",[7,4,5,5]],
  [88,"SSR","yeti","crimson","crown","fireplace","food_treat","Snack Hoarder Yeti","零食囤货雪怪","#FOODIE","#美食控","Winter therapy isn't advice—it's one ridiculously well-picked flavor treat.","冬天最好的安慰不是大道理，是一份挑得准的风味犒劳。",[7,4,7,8]],
  [89,"N","fox","obsidian","none","night_snow","tech_desk","Minimalist Desk Fox","极简桌面雪狐","#CLEAN","#极简派","Keeps exactly three objects on their desk—every single one chosen with care.","书桌永远只留三件器物，但每一件都经得起细看。",[5,2,8,5]],
  [90,"UR","cocoa","obsidian","crown","fireplace","cozy_home","Golden Solstice Archmage","冬至金箔大魔导","#GOLD","#终极暖冬","Master of warmth and impeccable taste—radiates pure holiday main-character energy.","温暖与品位的终极化身，出场自带主角级圣诞金光。",[8,4,8,8]],
  [91,"SR","dragon","candy","star","candy_hall","food_treat","Sugar-Glaze Wyvern","糖霜飞翼小龙","#GLAZE","#甜趣派","Decorates gingerbread castles with architectural precision and dragon fire.","用龙息精准焦化糖霜，把姜饼屋修成哥特城堡。",[6,6,7,6]],
  [92,"NAUGHTY","boss","classic","snowcap","night_snow","out_exp","Seedance Cinema Idol","Seedance 霓虹机能娘","#SEEDANCE","#大片导演","Lavender-cyan ponytail and handheld cyber cam—turning one snowball throw into a 4K holiday blockbuster.","紫蓝高马尾配手持科技摄影机，雪地里随手一拍就是电影级 4K 圣诞名场面！",[7,7,8,8]],
  [93,"SSR","cat","crimson","halo","fireplace","cozy_home","Fireplace Velvet Lynx","壁炉丝绒圣诞猞猁","#LUXE","#高阶治愈","Exudes calm luxury—turns any ordinary living room into a boutique winter lodge.","自带高阶松弛感，往地毯一卧就能把客厅变成冬日度假屋。",[8,3,8,7]],
  [94,"SR","rgb","candy","halo","candy_hall","play_craft","Handheld Glow Elf","掌机微光小精灵","#HANDHELD","#掌机党","Plays cozy farming sims under the blanket until the battery blinks red.","躲在被窝里肝像素种田游戏，直到电量灯变红才肯睡。",[6,4,7,6]],
  [95,"SR","snowman","obsidian","star","night_snow","play_craft","Star-Gazer Snowman","观星望远镜雪人","#ASTRO","#浪漫派","Points out Orion's Belt on crisp December nights and loves thoughtful stories.","喜欢在晴朗十二月雪夜指认猎户座，偏爱有故事的礼物。",[6,3,7,6]],
  [96,"SSR","dragon","obsidian","star","synth_grid","tech_desk","Obsidian Prism Dragon","黑曜全息棱镜龙","#PRISM","#顶级稀有","Refracts holiday lights into crisp rainbow pixels across the entire room.","能把一束圣诞彩灯折射成满屋刀刻般锐利的彩虹像素光。",[6,6,8,7]],
  [97,"N","penguin","aurora","none","aurora_sky","out_exp","Hot-Spring Penguin","雪见温泉小企鹅","#ONSEN","#泡汤控","Firmly believes winter only makes sense if hot springs or spa days are involved.","坚信冬天的正确打开方式，必须配上一场热气腾腾的泡汤。",[8,2,6,5]],
  [98,"UR","ninja","crimson","crown","night_snow","tech_desk","Santa's Shadow Ace","圣诞影武者王牌","#ACE","#传说速递","Invisible, zero-stress, always delivers the exact dream gift before midnight.","无声无息零失误，总在零点钟声前送出最戳心窝的那一件。",[6,6,8,8]],
  [99,"NAUGHTY","naughty","cyber","crown","coal_vault","play_craft","Belly-Laugh Holiday Naiwa","捧腹狂笑圣诞奶蛙","#LOL99","#精神圣体","Clutches its round belly roaring with laughter at midnight—turning every group chat into pure holiday chaos.","平安夜零点捂着圆肚皮笑到打鸣，把全网淘气黑名单笑成了年度限定 VIP！",[5,8,7,8]],
  [100,"UR","boss","crimson","crown","fireplace","out_exp","Santa's Evil Twin","邪恶圣诞老人本体","#BOSS100","#百号传说","Hacked the North Pole wishlist—bans boring gifts and drops pure main-character surprises at midnight.","黑进北极许愿系统的终极 Boss：把无聊礼物全拉黑，平安夜只派发王炸惊喜！",[8,8,8,8]],
];

export const CARD_DEX: DexCardDefinition[] = RAW_DEX.map((row) => ({
  id: row[0],
  cardNo: `NO. ${String(row[0]).padStart(3, "0")} // 2026`,
  rarity: row[1],
  visual: {
    archetype: row[2],
    paletteVariant: row[3],
    accessory: row[4],
    scene: row[5],
  },
  vibe: row[6],
  nameEn: row[7],
  nameZh: row[8],
  tagEn: row[9],
  tagZh: row[10],
  quoteEn: row[11],
  quoteZh: row[12],
  stats: {
    warm: row[13][0],
    chaos: row[13][1],
    taste: row[13][2],
    luck: row[13][3],
  },
}));

const DEX_BY_ID = new Map<number, DexCardDefinition>(CARD_DEX.map((c) => [c.id, c]));

export function getDexCardById(id: number): DexCardDefinition {
  return DEX_BY_ID.get(id) ?? CARD_DEX[0];
}

export function dexCardToSeed(card: DexCardDefinition): CardSeed {
  const legacyCharId =
    card.visual.archetype === "cocoa" ||
    card.visual.archetype === "rgb" ||
    card.visual.archetype === "naughty" ||
    card.visual.archetype === "ninja" ||
    card.visual.archetype === "yeti" ||
    card.visual.archetype === "fox" ||
    card.visual.archetype === "penguin" ||
    card.visual.archetype === "boss"
      ? card.visual.archetype
      : "cocoa";

  return {
    cardId: card.id,
    charId: legacyCharId,
    rarity: card.rarity,
    cardNo: card.cardNo,
    quoteIdx: 0,
    stats: { ...card.stats },
  };
}

function fnv1a(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Pulls one of the 100 unique cards with true TCG chase odds (decoupled from card count!):
// 60.9% N (Bronze) / 28% SR (Silver) / 10% SSR (Rose-Gold) / 1% UR (24K Gold) / 0.1% NAUGHTY (Rainbow Secret)
export function pullDexCard(
  answers: RecipientAnswers | null,
  entropySeed: string,
  preferUnownedIds?: Set<number>
): DexCardDefinition {
  const h1 = fnv1a(`rarity:${entropySeed}`);
  const h2 = fnv1a(`pick:${entropySeed}:${answers?.vibes.join(",") ?? "any"}:${answers?.chaosTrait ?? "any"}`);
  const roll = h1 % 1000;

  let targetRarity: Rarity;
  if (roll < 1) {
    targetRarity = "NAUGHTY"; // 0.1% (1 in 1,000!)
  } else if (roll < 11) {
    targetRarity = "UR"; // 1.0% (1 in 100)
  } else if (roll < 111) {
    targetRarity = "SSR"; // 10.0%
  } else if (roll < 391) {
    targetRarity = "SR"; // 28.0%
  } else {
    targetRarity = "N"; // 60.9%
  }

  let pool = CARD_DEX.filter((c) => c.rarity === targetRarity);

  // Subtle vibe affinity (~65% of pulls match user's vibes while leaving 35% open so all 100 cards remain collectible!)
  if (answers && answers.vibes.length > 0 && h2 % 100 < 65) {
    const vibeMatches = pool.filter((c) => answers.vibes.includes(c.vibe));
    if (vibeMatches.length > 0) pool = vibeMatches;
  }

  // Exact 50% new-card / 50% duplicate rate whenever the rolled rarity pool has both owned & unowned cards
  if (preferUnownedIds && preferUnownedIds.size > 0 && preferUnownedIds.size < 100) {
    const unownedInPool = pool.filter((c) => !preferUnownedIds.has(c.id));
    const ownedInPool = pool.filter((c) => preferUnownedIds.has(c.id));
    if (unownedInPool.length > 0 && ownedInPool.length > 0) {
      const hNovelty = fnv1a(`novelty:${entropySeed}`);
      pool = hNovelty % 100 < 50 ? unownedInPool : ownedInPool;
    }
  }

  return pool[h2 % pool.length];
}
