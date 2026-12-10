import type { CardSeed, CharId, Rarity, RecipientAnswers } from "./types";
import { dexCardToSeed, getDexCardById, pullDexCard } from "./cardDex";
import { SCENE_BG_COLORS } from "@/components/pixelArt";

export interface CharacterMeta {
  id: CharId;
  shortNo: string;
  nameEn: string;
  nameZh: string;
  tagEn: string;
  tagZh: string;
  quotesEn: [string, string];
  quotesZh: [string, string];
  bg: [string, string];
  rayColor: string;
  haloColor: string;
}

// Legacy 8 character lookup retained for compatibility; all new pulls resolve directly via CARD_DEX (1..100)
export const CHARACTERS: Record<CharId, CharacterMeta> = {
  cocoa: {
    id: "cocoa",
    shortNo: "042",
    nameEn: "Cozy Cocoa Wizard",
    nameZh: "冬日热可可法师",
    tagEn: "#COZY",
    tagZh: "#暖冬派",
    quotesEn: [
      "Blanket mode permanent. Only accepts warm, zero-clutter comfort upgrades.",
      "Refuses to leave the blanket fortress until Jan 2nd. Easily bribed with great coffee.",
    ],
    quotesZh: [
      "毛毯就是本体，圣诞夜只接受有温度、不费神的贴心好物。",
      "一入冬自动开启壁炉结界，拒收吃灰摆件，一杯好咖啡就能收买。",
    ],
    bg: SCENE_BG_COLORS.fireplace.bg,
    rayColor: SCENE_BG_COLORS.fireplace.ray,
    haloColor: SCENE_BG_COLORS.fireplace.halo,
  },
  rgb: {
    id: "rgb",
    shortNo: "001",
    nameEn: "RGB Desk Elf",
    nameZh: "赛博桌面精灵",
    tagEn: "#TECH",
    tagZh: "#桌搭控",
    quotesEn: [
      "Upgrades cables at 2 AM and grades every holiday gift on a secret spec sheet.",
      "Zero patience for dust-collectors. Sleek, useful daily gear wins every time.",
    ],
    quotesZh: [
      "凌晨两点还在调桌面灯效，内心用参数表给每件礼物打分。",
      "拒绝无用装饰，实用顺手的小装备比任何仪式感都管用。",
    ],
    bg: SCENE_BG_COLORS.synth_grid.bg,
    rayColor: SCENE_BG_COLORS.synth_grid.ray,
    haloColor: SCENE_BG_COLORS.synth_grid.halo,
  },
  naughty: {
    id: "naughty",
    shortNo: "007",
    nameEn: "Chaos Gingerbread",
    nameZh: "抽象姜饼战神",
    tagEn: "#CHAOS",
    tagZh: "#整活王",
    quotesEn: [
      "Wraps gifts 9 minutes before the party and turns the group chat into chaos.",
      "Serious gifts are overrated—the weirder the inside joke, the better.",
    ],
    quotesZh: [
      "聚会前九分钟才找包装纸，却总能把群聊带偏成名场面。",
      "一本正经的礼物太无聊，越有梗越能点燃全场气氛。",
    ],
    bg: SCENE_BG_COLORS.coal_vault.bg,
    rayColor: SCENE_BG_COLORS.coal_vault.ray,
    haloColor: SCENE_BG_COLORS.coal_vault.halo,
  },
  ninja: {
    id: "ninja",
    shortNo: "005",
    nameEn: "Midnight Gift Ninja",
    nameZh: "压哨包礼忍者",
    tagEn: "#CLUTCH",
    tagZh: "#极限派",
    quotesEn: [
      "Finishes wrapping with 90 seconds to spare and still nails the ribbon bow.",
      "Speedrunner energy: same-day wins and instant codes beat waiting on shipping.",
    ],
    quotesZh: [
      "永远卡在截止前九十秒完工，蝴蝶结却系得最工整。",
      "效率拉满不拖泥带水，电子权益和当日达就是最佳拍档。",
    ],
    bg: SCENE_BG_COLORS.night_snow.bg,
    rayColor: SCENE_BG_COLORS.night_snow.ray,
    haloColor: SCENE_BG_COLORS.night_snow.halo,
  },
  yeti: {
    id: "yeti",
    shortNo: "088",
    nameEn: "Snack Hoarder Yeti",
    nameZh: "零食囤货雪怪",
    tagEn: "#FOODIE",
    tagZh: "#美食控",
    quotesEn: [
      "Winter therapy isn't advice—it's one ridiculously well-picked flavor treat.",
      "Full radar lock on top-tier coffee and treats. Dodge their pet peeves and you win.",
    ],
    quotesZh: [
      "冬天最好的安慰不是大道理，是一份挑得准的风味犒劳。",
      "对好吃好喝雷达全开，避开雷区口味就能直接封神。",
    ],
    bg: SCENE_BG_COLORS.aurora_sky.bg,
    rayColor: SCENE_BG_COLORS.aurora_sky.ray,
    haloColor: SCENE_BG_COLORS.aurora_sky.halo,
  },
  fox: {
    id: "fox",
    shortNo: "003",
    nameEn: "Cinema Snow Fox",
    nameZh: "冬夜影院雪狐",
    tagEn: "#FILM",
    tagZh: "#体验派",
    quotesEn: [
      "Would trade ten shelf trinkets for one unforgettable midnight IMAX ticket.",
      "Collects memories, not shelf clutter. A killer ticket voucher rules the winter.",
    ],
    quotesZh: [
      "愿用十个吃灰摆件，换一场难忘的冬夜首映场。",
      "收藏回忆不收藏杂物，一张好体验券就能开心整个冬天。",
    ],
    bg: SCENE_BG_COLORS.candy_hall.bg,
    rayColor: SCENE_BG_COLORS.candy_hall.ray,
    haloColor: SCENE_BG_COLORS.candy_hall.halo,
  },
  penguin: {
    id: "penguin",
    shortNo: "008",
    nameEn: "Hibernate Penguin",
    nameZh: "冬眠待机企鹅",
    tagEn: "#CHILL",
    tagZh: "#充电中",
    quotesEn: [
      "Quietly in low-power mode while holding gold-medal standards for comfort.",
      "Skip the noisy gimmicks—helping them recharge is the real holiday MVP move.",
    ],
    quotesZh: [
      "表面安静待机，实际对舒适度和松弛感要求极高。",
      "别送花里胡哨的麻烦，帮我舒服躺平就是今年最佳礼物。",
    ],
    bg: SCENE_BG_COLORS.night_snow.bg,
    rayColor: SCENE_BG_COLORS.night_snow.ray,
    haloColor: SCENE_BG_COLORS.night_snow.halo,
  },
  boss: {
    id: "boss",
    shortNo: "012",
    nameEn: "North Pole Boss",
    nameZh: "北极兜底大管家",
    tagEn: "#MVP",
    tagZh: "#靠谱王",
    quotesEn: [
      "Says holiday planning is exhausting while secretly keeping the whole crew fed.",
      "Spends all year taking care of everyone else—finally deserves an effortless treat.",
    ],
    quotesZh: [
      "嘴上说着好麻烦，暗中早就把全场安排稳稳兜住。",
      "平时总在照顾别人，今年圣诞轮到一份真正省心的犒赏。",
    ],
    bg: SCENE_BG_COLORS.fireplace.bg,
    rayColor: SCENE_BG_COLORS.fireplace.ray,
    haloColor: SCENE_BG_COLORS.fireplace.halo,
  },
};

export const RARITY_LABELS: Record<Rarity, { en: string; zh: string; edition: string }> = {
  N: { en: "N", zh: "N 普通", edition: "2026 ED." },
  SR: { en: "SR", zh: "SR 闪耀", edition: "SHINE" },
  SSR: { en: "SSR", zh: "SSR 传奇", edition: "1ST ED." },
  UR: { en: "UR", zh: "UR 典藏", edition: "HOLO" },
  NAUGHTY: { en: "NAUGHTY", zh: "捣蛋精灵", edition: "COAL" },
};

export function generateCardSeed(
  answers: RecipientAnswers,
  entropySeed: string,
  ownedIds?: Set<number>
): CardSeed {
  const card = pullDexCard(answers, entropySeed, ownedIds);
  return dexCardToSeed(card);
}

export function resolveCardFromSeed(seed: CardSeed) {
  const id = typeof seed.cardId === "number" && seed.cardId >= 1 && seed.cardId <= 100 ? seed.cardId : 42;
  return getDexCardById(id);
}
