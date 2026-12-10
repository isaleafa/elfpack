import type { Lang } from "./types";

export interface CopyDict {
  brandSub: string;
  navRip: string;
  navQuiz: string;
  navDex: string;
  heroBadge: string;
  heroTitle: string;
  heroSub: string;
  ctaQuiz: string;
  ctaDex: string;
  savePngTitle: string;
  savePngHint: string;
  downloadPng: string;
}

const EN: CopyDict = {
  brandSub: "RETRO HOLIDAY PIXEL TCG · 16 MBTI",
  navRip: "RIP PACKS",
  navQuiz: "HOLIDAY MBTI",
  navDex: "DEX",
  heroBadge: "PRESS START · 2026 HOLIDAY EDITION",
  heroTitle: "Rip Retro Pixel Packs. Reveal Your Holiday MBTI.",
  heroSub:
    "Hand-tear a 3D foil booster pack to collect 100 bespoke pixel cards, gift spare duplicates to friends, and take the 16-question scored Holiday MBTI test.",
  ctaQuiz: "Take Holiday MBTI Test",
  ctaDex: "100-Card Dex",
  savePngTitle: "Save & Share Your Card",
  savePngHint: "Long-press the card on mobile or download the crisp 750×1050 PNG.",
  downloadPng: "Download PNG",
};

const ZH: CopyDict = {
  brandSub: "复古圣诞集换卡 · 16 型圣诞人格",
  navRip: "抽卡",
  navQuiz: "圣诞人格",
  navDex: "图鉴",
  heroBadge: "PRESS START · 2026 圣诞限定版",
  heroTitle: "手撕 3D 圣诞像素卡，测出你的 16 型圣诞人格。",
  heroSub:
    "0 登录即玩：亲手撕开复古 3D 铝箔卡包收集 100 张独立精绘像素卡、把重复卡转赠好友 3D 拆包，还能通过 16 题综合评分测出你的 2026 圣诞 MBTI 诊断书。",
  ctaQuiz: "测我的圣诞人格",
  ctaDex: "百卡图鉴",
  savePngTitle: "保存高清卡片晒图",
  savePngHint: "手机长按上方卡片直接存相册，或一键下载 750×1050 复古 PNG。",
  downloadPng: "下载高清 PNG",
};

export function getCopy(lang: Lang): CopyDict {
  return lang === "zh" ? ZH : EN;
}
