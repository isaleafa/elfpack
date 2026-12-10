export type MbtiAxis = "CP" | "WK" | "EL" | "GM";
export type MbtiLetter = "C" | "P" | "W" | "K" | "E" | "L" | "G" | "M";

export type HolidayMbtiCode =
  | "CWEG"
  | "CWEM"
  | "CWLG"
  | "CWLM"
  | "CKEG"
  | "CKEM"
  | "CKLG"
  | "CKLM"
  | "PWEG"
  | "PWEM"
  | "PWLG"
  | "PWLM"
  | "PKEG"
  | "PKEM"
  | "PKLG"
  | "PKLM";

export type LikertScore = -2 | -1 | 0 | 1 | 2;

export interface MbtiQuestion {
  id: string;
  axis: MbtiAxis;
  /** Which pole of the axis "Strongly Agree (+2)" supports */
  targetLetter: MbtiLetter;
  weight: number;
  emoji: string;
  statementEn: string;
  statementZh: string;
}

export interface HolidayMbtiProfile {
  code: HolidayMbtiCode;
  nameEn: string;
  nameZh: string;
  taglineEn: string;
  taglineZh: string;
  tagsEn: [string, string, string];
  tagsZh: [string, string, string];
  descEn: string;
  descZh: string;
  vibeTipEn: string;
  vibeTipZh: string;
  signatureCardId: number; // Maps to /public/cards/XXX.jpg (1..100)
  bestMatchCode: HolidayMbtiCode;
  chaosRivalCode: HolidayMbtiCode;
  accentHex: string;
}

export interface MbtiAxisScore {
  axis: MbtiAxis;
  leftLetter: MbtiLetter;
  rightLetter: MbtiLetter;
  leftLabelEn: string;
  leftLabelZh: string;
  rightLabelEn: string;
  rightLabelZh: string;
  leftPct: number; // 0..100
  rightPct: number; // 0..100
  winner: MbtiLetter;
}

export interface MbtiResult {
  code: HolidayMbtiCode;
  profile: HolidayMbtiProfile;
  axes: [MbtiAxisScore, MbtiAxisScore, MbtiAxisScore, MbtiAxisScore];
}

export const MBTI_QUESTIONS: MbtiQuestion[] = [
  // Round 1 — Core Anchor Statements (weight 1.15)
  {
    id: "q1",
    axis: "CP",
    targetLetter: "C",
    weight: 1.15,
    emoji: "🛋️",
    statementEn:
      "If Christmas Eve were completely up to me, I'd wrap up in a blanket with a hot drink and a cozy winter movie.",
    statementZh: "如果平安夜完全由我安排，我最想裹着毛毯喝热饮、在家静静看一部冬日老电影。",
  },
  {
    id: "q2",
    axis: "WK",
    targetLetter: "W",
    weight: 1.15,
    emoji: "🥹",
    statementEn:
      "Seeing a friend genuinely touched by my gift means way more to me than getting a room full of laughs.",
    statementZh: "交换礼物时，看到朋友感动得眼眶一热，比全场笑成一团更能让我觉得值回票价。",
  },
  {
    id: "q3",
    axis: "EL",
    targetLetter: "E",
    weight: 1.15,
    emoji: "📋",
    statementEn:
      "By mid-December, I've usually already mapped out my holiday plans and checked off most of my gift list.",
    statementZh: "通常在十二月中旬，我就已经把过节安排和礼物清单在心里盘算得八九不离十了。",
  },
  {
    id: "q4",
    axis: "GM",
    targetLetter: "G",
    weight: 1.15,
    emoji: "🎁",
    statementEn:
      "If Santa offered me one gift, I'd pick a thoughtfully crafted object I'll happily use all year long.",
    statementZh: "如果圣诞老人送我一份礼物，我更想要一件每天都能用上、质感拉满的心头好物。",
  },

  // Round 2 — Reverse-Keyed Pole Statements (weight 1.0)
  {
    id: "q5",
    axis: "CP",
    targetLetter: "P",
    weight: 1.0,
    emoji: "🥂",
    statementEn:
      "Christmas needs a lively crowd—clinking glasses, loud countdowns, and group photos make the night feel real.",
    statementZh: "圣诞节就是要人多热闹！和一群朋友举杯碰杯、倒数欢呼、拍合照才算真正过节。",
  },
  {
    id: "q6",
    axis: "WK",
    targetLetter: "K",
    weight: 1.0,
    emoji: "🤪",
    statementEn:
      "For a holiday group photo, I'd happily wear a blinking LED meme sweater just to steal the spotlight.",
    statementZh: "如果拍圣诞合照要挑主题穿搭，我宁愿穿件带发光彩灯的抽象丑毛衣抢占全场焦点！",
  },
  {
    id: "q7",
    axis: "EL",
    targetLetter: "L",
    weight: 1.0,
    emoji: "⚡",
    statementEn:
      "Deadlines never scare me—my best holiday inspiration mysteriously strikes at 11 PM on December 23.",
    statementZh: "我对截止时间毫无恐惧——我的最佳过节灵感往往在 12 月 23 号深夜才会突然爆发。",
  },
  {
    id: "q8",
    axis: "GM",
    targetLetter: "M",
    weight: 1.0,
    emoji: "🎟️",
    statementEn:
      "A winter concert, hot-spring getaway, or midnight feast stays with me way longer than any physical keepsake.",
    statementZh: "比起拆开一件实物摆件，一场冬夜演出、泡汤小旅行或大餐更能让我回味一整年。",
  },

  // Round 3 — Nuanced Lifestyle Scenarios (weight 1.0)
  {
    id: "q9",
    axis: "CP",
    targetLetter: "C",
    weight: 1.0,
    emoji: "🔥",
    statementEn:
      "Quiet snowfall, vinyl jazz, and warm lamplight recharge me way more than a buzzing holiday party.",
    statementZh: "相比灯红酒绿的热闹派对，我更容易被壁炉噼啪声、黑胶爵士和安静落雪的夜晚治愈。",
  },
  {
    id: "q10",
    axis: "WK",
    targetLetter: "W",
    weight: 1.0,
    emoji: "✉️",
    statementEn:
      "I'm a sucker for heartfelt rituals—a handwritten card or sincere wish is something I'll treasure for years.",
    statementZh: "我特别吃仪式感这一套：一张认真手写的小卡片、一段走心祝福，我能珍藏很久。",
  },
  {
    id: "q11",
    axis: "EL",
    targetLetter: "E",
    weight: 1.0,
    emoji: "🧭",
    statementEn:
      "For holiday dinners or outings, I prefer booking tables and checking routes early instead of winging it.",
    statementZh: "圣诞聚餐或出行时，我习惯提前订好座位、记好大家忌口，不喜欢到了现场临时抓瞎。",
  },
  {
    id: "q12",
    axis: "GM",
    targetLetter: "G",
    weight: 1.0,
    emoji: "✨",
    statementEn:
      "A year later, spotting a favorite holiday keepsake still glowing on my desk instantly brings the warmth back.",
    statementZh: "一年后回想起这个圣诞节，看到手边那件陪了自己一整年的质感小物会觉得格外温暖。",
  },

  // Round 4 — Spontaneous Instincts (weight 1.0)
  {
    id: "q13",
    axis: "CP",
    targetLetter: "P",
    weight: 1.0,
    emoji: "🎤",
    statementEn:
      "If the group chat yells 'need one more for tonight's holiday hangout!', I'm almost always tempted to rally.",
    statementZh: "只要群里有人喊一句「今晚圣诞局差一人」，哪怕原本打算早睡我也经常心动冲出门。",
  },
  {
    id: "q14",
    axis: "WK",
    targetLetter: "K",
    weight: 1.0,
    emoji: "🤣",
    statementEn:
      "During gift exchanges, I can't resist slipping in a hilarious plot twist or gloriously weird surprise.",
    statementZh: "挑礼物或安排惊喜时，我总忍不住想整点让人笑到拍桌的反转彩蛋或离谱好物。",
  },
  {
    id: "q15",
    axis: "EL",
    targetLetter: "L",
    weight: 1.0,
    emoji: "🎲",
    statementEn:
      "The best festive nights aren't scripted—following twinkling street lights into hidden gems is peak magic.",
    statementZh: "过节最棒的瞬间从不在死板攻略里，走到哪算哪、全靠直觉撞进宝藏小店才最带感！",
  },
  {
    id: "q16",
    axis: "GM",
    targetLetter: "M",
    weight: 1.0,
    emoji: "📸",
    statementEn:
      "To me, wrapped boxes are just a bonus—the unforgettable midnight stories we make together are the real gift.",
    statementZh: "对我来说，实物礼盒只是锦上添花，那个晚上大家一起笑到肚子痛的记忆才是主角。",
  },
];

export const HOLIDAY_MBTI_PROFILES: Record<HolidayMbtiCode, HolidayMbtiProfile> = {
  CWEG: {
    code: "CWEG",
    nameEn: "Fireside Ritual Keeper",
    nameZh: "壁炉仪式守望者",
    taglineEn: "Warm blankets, early prep, timeless taste.",
    taglineZh: "暖炉毛毯、稳妥筹备、永不踩雷的冬日品位担当。",
    tagsEn: ["#COZY", "#RITUAL", "#ZERO-FLOP"],
    tagsZh: ["#暖冬本体", "#仪式感", "#稳稳幸福"],
    descEn:
      "You turn December into a warm Studio Ghibli film. You prep early, avoid loud crowds, and believe one thoughtful everyday keepsake beats ten flashy gimmicks.",
    descZh:
      "你天生擅长把十二月过成温暖的冬日电影。提前悄悄安排妥当、偏爱安静的暖炉氛围，坚信一件每天用得上的走心好物胜过十件浮夸噱头。",
    vibeTipEn: "Lights up for: specialty coffee beans, plush throws, and quiet candlelit nights.",
    vibeTipZh: "戳中开关：精品热饮豆、软糯居家织物与不被打扰的暖灯夜晚。",
    signatureCardId: 42,
    bestMatchCode: "PWEM",
    chaosRivalCode: "PKLG",
    accentHex: "#F5C542",
  },
  CWEM: {
    code: "CWEM",
    nameEn: "Snowlight Dreamer",
    nameZh: "雪夜慢时光诗人",
    taglineEn: "Soft snowfall, stargazing & cinema nights.",
    taglineZh: "落雪观星、提前约好的冬夜首映与温柔治愈。",
    tagsEn: ["#ROMANTIC", "#STARGAZER", "#CALM"],
    tagsZh: ["#雪夜浪漫", "#慢生活", "#治愈系"],
    descEn:
      "You crave peaceful wonder over frantic shopping. Planning a quiet hot-spring weekend or midnight film screening fills your soul way more than unwrapping clutter.",
    descZh:
      "比起人挤人的商场狂欢，你更钟情安静的冬日奇遇。提前订好一场雪夜泡汤、小众演出或午夜电影，比堆满桌子的摆件更能点亮你的眼睛。",
    vibeTipEn: "Lights up for: cozy cinema tickets, winter hot springs & handwritten notes.",
    vibeTipZh: "戳中开关：冬夜好电影、温泉泡汤券与一张手写小卡片。",
    signatureCardId: 95,
    bestMatchCode: "PWEG",
    chaosRivalCode: "PKLG",
    accentHex: "#56CFE1",
  },
  CWLG: {
    code: "CWLG",
    nameEn: "Blanket Clutch Angel",
    nameZh: "被窝压哨暖心派",
    taglineEn: "Slow to start, somehow nails the sweetest touch.",
    taglineZh: "表面佛系拖延，压哨出手却总能暖进人心窝。",
    tagsEn: ["#SOFT", "#CLUTCH", "#SWEET"],
    tagsZh: ["#温柔佛系", "#压哨超神", "#贴心派"],
    descEn:
      "You hibernate under a fleece quilt until Dec 22—then mysteriously pull off the warmest, most heartfelt gesture at the eleventh hour without breaking a sweat.",
    descZh:
      "十二月中旬你还在被窝里安静冬眠，但一到压哨时刻总能灵光乍现，挑出最温柔熨帖的贴心好物，属于自带暖意的隐形高情商玩家。",
    vibeTipEn: "Lights up for: extra marshmallows, instant cozy treats & zero-stress evenings.",
    vibeTipZh: "戳中开关：双倍棉花糖热可可、零负担居家好物与懒觉早晨。",
    signatureCardId: 2,
    bestMatchCode: "PWEG",
    chaosRivalCode: "PKEG",
    accentHex: "#F4A28C",
  },
  CWLM: {
    code: "CWLM",
    nameEn: "Solstice Daydreamer",
    nameZh: "冬至松弛漫游者",
    taglineEn: "Doing nothing on Dec 25 is a luxury artform.",
    taglineZh: "把圣诞节安心躺平这件事，活成顶级高级享受。",
    tagsEn: ["#ZEN", "#CHILL", "#NO-RUSH"],
    tagsZh: ["#顶级松弛", "#随性治愈", "#慢充电"],
    descEn:
      "Zero calendar invites, zero pressure. You follow your winter mood—maybe a spontaneous bookstore stroll, maybe six hours of rain sounds and warm tea.",
    descZh:
      "日程表清空就是你最好的圣诞礼物。你不爱赶场，顺着心情逛进一家暖灯独立书店，或伴着落雪白噪音喝杯热茶，就是满分过节方式。",
    vibeTipEn: "Lights up for: spa vouchers, indie books & unhurried winter afternoons.",
    vibeTipZh: "戳中开关：肩颈理疗体验、独立书店奇遇与没人催的冬日下午。",
    signatureCardId: 50,
    bestMatchCode: "PWEM",
    chaosRivalCode: "PKEG",
    accentHex: "#3EE07F",
  },
  CKEG: {
    code: "CKEG",
    nameEn: "Cozy Meme Architect",
    nameZh: "居家桌搭造梗师",
    taglineEn: "Organized specs by day, chaotic genius by night.",
    taglineZh: "参数表打分的秩序极客，骨子里藏着反差冷幽默。",
    tagsEn: ["#DESK", "#GEEK", "#DEADPAN"],
    tagsZh: ["#桌搭控", "#冷面笑匠", "#细节狂"],
    descEn:
      "You love staying in with your RGB desk, meticulously planning clever gag-yet-actually-awesome gear that makes friends laugh first and use every single day after.",
    descZh:
      "你喜欢守着自己的桌面小宇宙，提前做足功课，专挑那种「第一眼笑出声、第二天真香离不开」的硬核宝藏好物，外表冷静内心全是梗。",
    vibeTipEn: "Lights up for: clever desk gadgets, artisan keycaps & witty pixel collectibles.",
    vibeTipZh: "戳中开关：脑洞桌面外设、复古像素周边与高品位趣味小物。",
    signatureCardId: 1,
    bestMatchCode: "PKEM",
    chaosRivalCode: "PWLM",
    accentHex: "#56CFE1",
  },
  CKEM: {
    code: "CKEM",
    nameEn: "Couch Co-Op Legend",
    nameZh: "沙发开黑气氛王",
    taglineEn: "Hands over the better controller & doubles the snacks.",
    taglineZh: "永远把好手柄让给朋友，顺手备齐双倍补给的宅家王者。",
    tagsEn: ["#CO-OP", "#SNACKS", "#FUN"],
    tagsZh: ["#开黑搭子", "#零食管够", "#快乐源泉"],
    descEn:
      "Why freeze outside when the best Christmas party is right on your plaid sofa? You plan raid nights, board-game marathons, and legendary snack spreads.",
    descZh:
      "外面寒风呼啸，最好的圣诞派对明明就在你家红格沙发上！你擅长提前攒局联机开黑、桌游通宵和双倍爆米花补给，和你宅一起从不冷场。",
    vibeTipEn: "Lights up for: co-op games, gourmet snack tins & late-night hotpot nights.",
    vibeTipZh: "戳中开关：双人联机游戏、豪华零食罐与深夜热腾腾火锅局。",
    signatureCardId: 87,
    bestMatchCode: "PKEM",
    chaosRivalCode: "CWEM",
    accentHex: "#3EE07F",
  },
  CKLG: {
    code: "CKLG",
    nameEn: "Blanket Chaos Goblin",
    nameZh: "被窝整活反骨喵",
    taglineEn: "Looks innocent right before batting the star off the tree.",
    taglineZh: "一脸无辜盯着你，下一秒就能把圣诞气氛带偏成名场面。",
    tagsEn: ["#CHAOS", "#CAT-ENERGY", "#MEME"],
    tagsZh: ["#反骨萌", "#宅家整活", "#盲盒体质"],
    descEn:
      "Low social battery, maximum mischief. You operate on pure feline instincts—last-minute wild gift energy paired with an uncanny eye for delightfully weird treasures.",
    descZh:
      "社交电量低但整活能量满格！你自带猫咪般的反骨气质，平时懒得社交，压哨出击却总能掏出让人哭笑不得、又莫名上头的神奇好物。",
    vibeTipEn: "Lights up for: quirky limited blind boxes, cozy chaos & zero-boring gifts.",
    vibeTipZh: "戳中开关：稀奇古怪限定盲盒、反差萌周边与拒绝无聊的惊喜。",
    signatureCardId: 20,
    bestMatchCode: "PKLM",
    chaosRivalCode: "PWEG",
    accentHex: "#FF4D6D",
  },
  CKLM: {
    code: "CKLM",
    nameEn: "Midnight Plot Twister",
    nameZh: "午夜反转脑洞王",
    taglineEn: "Acts chaotic, somehow drops the unforgettable plot twist.",
    taglineZh: "看着最随性最爱开玩笑，关键时刻永远贡献全场神反转。",
    tagsEn: ["#TWIST", "#WILDCARD", "#ICONIC"],
    tagsZh: ["#神反转", "#脑洞天花板", "#隐藏王者"],
    descEn:
      "You hate predictable holiday scripts. Whether it's a hilarious decoy prank before the real surprise or a spontaneous midnight adventure, everyone remembers your twist.",
    descZh:
      "你最受不了按部就班的套路过节。无论是先递个搞笑整蛊盒再揭晓真正王炸，还是凌晨突发奇想的神奇点子，每年圣诞名场面都有你的手笔。",
    vibeTipEn: "Lights up for: clever surprises, mystery experiences & plot-twist stories.",
    vibeTipZh: "戳中开关：意想不到的反转彩蛋、密室/演出奇遇与好笑的深夜故事。",
    signatureCardId: 77,
    bestMatchCode: "PWLG",
    chaosRivalCode: "CWEG",
    accentHex: "#A855F7",
  },
  PWEG: {
    code: "PWEG",
    nameEn: "North Pole Captain",
    nameZh: "北极全场大管家",
    taglineEn: "Says planning is tiring while secretly carrying the whole crew.",
    taglineZh: "嘴上说着好麻烦，暗中早就把全场聚会和好礼稳稳兜住。",
    tagsEn: ["#MVP", "#RELIABLE", "#HOST"],
    tagsZh: ["#全场MVP", "#靠谱天花板", "#兜底王"],
    descEn:
      "You are the backbone of every December gathering. You book restaurants early, bring warm pies, and somehow pick gifts that fit every single person on your list.",
    descZh:
      "你是每次圣诞聚会绝对的定海神针。嘴上抱怨筹备太累，实际早就把餐厅、甜点、路线和每个人的贴心礼物安排得明明白白，有你在全场都安心。",
    vibeTipEn: "Lights up for: genuine appreciation, elevated daily upgrades & well-fed friends.",
    vibeTipZh: "戳中开关：被认真夸赞付出、高质感实用升级好物与热热闹闹干杯。",
    signatureCardId: 12,
    bestMatchCode: "CWLG",
    chaosRivalCode: "CKLG",
    accentHex: "#F5C542",
  },
  PWEM: {
    code: "PWEM",
    nameEn: "Starlight Host",
    nameZh: "冬夜极光引路人",
    taglineEn: "Turns ordinary December weekends into cinematic memories.",
    taglineZh: "自带圣诞主角光环，总能把普通冬日变成闪闪发光的回忆。",
    tagsEn: ["#MAGIC", "#AURORA", "#EXPERIENCE"],
    tagsZh: ["#主角光环", "#体验派", "#氛围大师"],
    descEn:
      "You radiate warm festive magic! You love bringing favorite people together for skating rinks, holiday concerts, and glowing street markets planned with effortless grace.",
    descZh:
      "你出场就自带温暖的圣诞极光滤镜！最擅长提前发现城里最棒的冰场、音乐会和圣诞市集，拉上在乎的人一起创造亮晶晶的年度回忆。",
    vibeTipEn: "Lights up for: live concerts, festive markets & sparkling shared adventures.",
    vibeTipZh: "戳中开关：现场演出票、圣诞市集热红酒与和重要的人共度的奇遇。",
    signatureCardId: 18,
    bestMatchCode: "CWEG",
    chaosRivalCode: "CKLG",
    accentHex: "#56CFE1",
  },
  PWLG: {
    code: "PWLG",
    nameEn: "Christmas Eve Ace",
    nameZh: "平安夜极限救急侠",
    taglineEn: "90 seconds to midnight—still lands the bullseye gift.",
    taglineZh: "哪怕卡在截止前九十秒，照样精准送出最戳心的那一件。",
    tagsEn: ["#CLUTCH", "#STEALTH", "#PRO"],
    tagsZh: ["#极限稳赢", "#神速直觉", "#靠谱玩家"],
    descEn:
      "Deadlines don't scare you—they unlock your superpower. Even at 7:45 PM on Christmas Eve, your sharp intuition and social radar somehow nail the dream gift.",
    descZh:
      "死线从不让你慌张，只会激活你的超级直觉！哪怕平安夜傍晚才出手，你照样能靠极强的观察力和行动力，稳准狠送出让人眼前一亮的好礼。",
    vibeTipEn: "Lights up for: sleek instant gear, effortless wins & lively midnight toasts.",
    vibeTipZh: "戳中开关：利落好用的科技/生活装备、默契碰杯与零拖沓的痛快局。",
    signatureCardId: 98,
    bestMatchCode: "CKLM",
    chaosRivalCode: "CWEG",
    accentHex: "#F5C542",
  },
  PWLM: {
    code: "PWLM",
    nameEn: "Lantern Street Roamer",
    nameZh: "星光街头漫游者",
    taglineEn: "No GPS needed—just follow twinkling lights & good food.",
    taglineZh: "从不开死板攻略，循着冬夜灯火与香气总能撞见惊喜。",
    tagsEn: ["#ROAM", "#LIVE", "#SPONTANEOUS"],
    tagsZh: ["#自由灵魂", "#街头寻宝", "#即兴浪漫"],
    descEn:
      "Your best Christmas nights are never scripted. You thrive on spontaneous winter walks, last-minute comedy shows, and late-night ramen stops with friends.",
    descZh:
      "你最爱的圣诞夜从来不在死板的行程表里。临时起意去听场脱口秀、循着灯火逛冬夜小街、顺路钻进热气腾腾的深夜拉面馆，处处都是惊喜。",
    vibeTipEn: "Lights up for: last-minute show tickets, late-night feasts & serendipity.",
    vibeTipZh: "戳中开关：说走就走的演出/展览、深夜美食局与不期而遇的小确幸。",
    signatureCardId: 27,
    bestMatchCode: "CKEG",
    chaosRivalCode: "PWEG",
    accentHex: "#F4A28C",
  },
  PKEG: {
    code: "PKEG",
    nameEn: "Festive Gala Trickster",
    nameZh: "派对策展整活王",
    taglineEn: "Turns a quiet snow fort into the hottest retro karaoke booth.",
    taglineZh: "策划力拉满的快乐制造机，提前把整活彩蛋埋进每个环节。",
    tagsEn: ["#DISCO", "#PARTY", "#CREATIVE"],
    tagsZh: ["#气氛担当", "#复古派对", "#创意鬼才"],
    descEn:
      "You combine master-level organization with pure chaotic joy. You plan secret-santa twists, retro playlists, and outrageous gag trophies everyone actually fights to keep.",
    descZh:
      "你把「超强执行力」和「顶级整活魂」完美合体！提前安排好复古歌单、抽签彩蛋和让人笑疯的限定奖杯，有你操盘的圣诞派对永远一票难求。",
    vibeTipEn: "Lights up for: retro gadgets, bold statement pieces & roaring group laughs.",
    vibeTipZh: "戳中开关：复古潮玩好物、吸睛穿搭单品与全场爆笑的仪式感。",
    signatureCardId: 33,
    bestMatchCode: "CWLM",
    chaosRivalCode: "CWLG",
    accentHex: "#38BDF8",
  },
  PKEM: {
    code: "PKEM",
    nameEn: "Arcade Party Spark",
    nameZh: "霓虹街机气氛组",
    taglineEn: "Turns every unboxing into a rhythmic combo streak.",
    taglineZh: "能量永不下线的圣诞电音小马达，走到哪都能点燃全场。",
    tagsEn: ["#ARCADE", "#ENERGY", "#VIBE"],
    tagsZh: ["#街机玩家", "#能量满格", "#快乐搭子"],
    descEn:
      "High voltage holiday joy! You rally friends early for arcade tournaments, karaoke battles, and festive theme nights where nobody leaves without crying from laughter.",
    descZh:
      "高能圣诞快乐制造机！提前吆喝全员开启街机对战、冬日 K 歌局或主题派对，只要有你在场，冷场两个字就不存在。",
    vibeTipEn: "Lights up for: arcade nights, interactive group experiences & upbeat beats.",
    vibeTipZh: "戳中开关：双人/多人好玩体验、街机电玩局与超嗨的聚会时光。",
    signatureCardId: 66,
    bestMatchCode: "CKEG",
    chaosRivalCode: "CWLM",
    accentHex: "#FF4D6D",
  },
  PKLG: {
    code: "PKLG",
    nameEn: "Last-Minute Wildcard",
    nameZh: "压哨抽象姜饼战神",
    taglineEn: "Wraps gifts 9 minutes before the party & becomes a legend.",
    taglineZh: "聚会前九分钟才找包装纸，却总能凭一己之力贡献年度名场面。",
    tagsEn: ["#WILDCARD", "#CHAOS", "#HILARIOUS"],
    tagsZh: ["#抽象战神", "#压哨整活", "#群聊焦点"],
    descEn:
      "Pure unfiltered December adrenaline! You show up nine minutes late with a wildly wrapped box that somehow steals the entire gift exchange and lives in group-chat lore forever.",
    descZh:
      "纯粹的十二月肾上腺素代言人！哪怕卡点进门、包装纸缠得像抽象艺术，掏出来的礼物却总能瞬间引爆全场笑点，成为群聊传颂一整年的传说。",
    vibeTipEn: "Lights up for: hilarious viral toys, bold snacks & unpredictable fun.",
    vibeTipZh: "戳中开关：绝妙整活好物、重口味零食大礼包与越离谱越开心的惊喜。",
    signatureCardId: 5,
    bestMatchCode: "CWEG",
    chaosRivalCode: "CWEM",
    accentHex: "#FF4D6D",
  },
  PKLM: {
    code: "PKLM",
    nameEn: "Midnight Boss Legend",
    nameZh: "平安夜王炸 Boss",
    taglineEn: "Bans boring gifts and drops pure main-character chaos at midnight.",
    taglineZh: "把无聊套路全拉黑，平安夜零点只派发全场尖叫的王炸惊喜！",
    tagsEn: ["#BOSS", "#MAIN-CHAR", "#LEGEND"],
    tagsZh: ["#终极Boss", "#王炸玩家", "#百号传说"],
    descEn:
      "The ultimate final boss of Christmas! Spontaneous, bold, hilarious, and unapologetically epic—you turn every holiday night into an unforgettable blockbuster story.",
    descZh:
      "圣诞节的终极王炸本体！随性大胆、幽默炸场、拒绝一切平庸敷衍——有你出没的圣诞夜从不是普通聚会，而是一场让所有人尖叫回味的大片现场。",
    vibeTipEn: "Lights up for: epic spontaneous nights, VIP surprises & legendary vibes.",
    vibeTipZh: "戳中开关：说走就走的高光之夜、反常规王炸惊喜与全员狂欢。",
    signatureCardId: 100,
    bestMatchCode: "CKLG",
    chaosRivalCode: "CWEG",
    accentHex: "#F5C542",
  },
};

export const ALL_MBTI_CODES: HolidayMbtiCode[] = Object.keys(
  HOLIDAY_MBTI_PROFILES
) as HolidayMbtiCode[];

export function isValidMbtiCode(raw: string | null | undefined): raw is HolidayMbtiCode {
  if (!raw) return false;
  return Object.prototype.hasOwnProperty.call(HOLIDAY_MBTI_PROFILES, raw.toUpperCase());
}

export function getMbtiProfile(code: string | null | undefined): HolidayMbtiProfile {
  const upper = (code ?? "").toUpperCase();
  if (isValidMbtiCode(upper)) return HOLIDAY_MBTI_PROFILES[upper];
  return HOLIDAY_MBTI_PROFILES.CWEG;
}

/**
 * Scores 16 Likert-scale answers (-2..+2, Strongly Disagree to Strongly Agree)
 * into a deterministic 16-type Holiday MBTI code + continuous 4-axis percentages (12%..88%).
 * Each axis has 2 forward-keyed + 2 reverse-keyed statements to eliminate acquiescence bias.
 */
export function scoreHolidayMbti(answers: Record<string, LikertScore>): MbtiResult {
  const axisDefs: {
    axis: MbtiAxis;
    left: MbtiLetter;
    right: MbtiLetter;
    leftEn: string;
    leftZh: string;
    rightEn: string;
    rightZh: string;
  }[] = [
    { axis: "CP", left: "C", right: "P", leftEn: "Cozy", leftZh: "宅家暖炉", rightEn: "Party", rightZh: "狂欢社交" },
    { axis: "WK", left: "W", right: "K", leftEn: "Warm", leftZh: "走心仪式", rightEn: "Chaos", rightZh: "抽象整活" },
    { axis: "EL", left: "E", right: "L", leftEn: "Early", leftZh: "提前稳妥", rightEn: "Clutch", rightZh: "压哨极限" },
    { axis: "GM", left: "G", right: "M", leftEn: "Gift", leftZh: "暖心好物", rightEn: "Memory", rightZh: "难忘体验" },
  ];

  const scores: MbtiAxisScore[] = axisDefs.map((def) => {
    let balance = 0; // positive => left pole, negative => right pole
    let maxBalance = 0;

    for (const q of MBTI_QUESTIONS) {
      if (q.axis !== def.axis) continue;
      const raw = answers[q.id];
      const val = typeof raw === "number" && Number.isFinite(raw) ? Math.max(-2, Math.min(2, raw)) : 0;
      const direction = q.targetLetter === def.left ? 1 : -1;
      balance += val * direction * q.weight;
      maxBalance += 2 * q.weight;
    }

    const norm = maxBalance > 0 ? balance / maxBalance : 0; // -1..+1
    let leftPct = Math.round(50 + norm * 38); // expressive 12%..88% spectrum
    leftPct = Math.max(12, Math.min(88, leftPct));

    // Avoid an ambiguous exact 50/50 split while preserving gentle nuance (51/49)
    const winner = balance >= 0 ? def.left : def.right;
    if (leftPct === 50) {
      leftPct = winner === def.left ? 51 : 49;
    }
    const rightPct = 100 - leftPct;

    return {
      axis: def.axis,
      leftLetter: def.left,
      rightLetter: def.right,
      leftLabelEn: def.leftEn,
      leftLabelZh: def.leftZh,
      rightLabelEn: def.rightEn,
      rightLabelZh: def.rightZh,
      leftPct,
      rightPct,
      winner,
    };
  });

  const code = scores.map((s) => s.winner).join("") as HolidayMbtiCode;
  return {
    code,
    profile: HOLIDAY_MBTI_PROFILES[code],
    axes: scores as [MbtiAxisScore, MbtiAxisScore, MbtiAxisScore, MbtiAxisScore],
  };
}
