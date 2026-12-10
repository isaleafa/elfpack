"use client";

import React, { useEffect, useRef, useState } from "react";
import type { CardSeed, Lang } from "@/lib/types";
import { RARITY_LABELS, resolveCardFromSeed } from "@/lib/cards";
import {
  getBespokeCardArtUrl,
  getCardAtlasRect,
  getLoadedCardAtlas,
  preloadCardAtlas,
} from "@/lib/cardArt";
import { fitWrappedText } from "@/lib/textWrap";
import {
  drawComposedSceneToCanvas,
  drawPixelGrid,
  PACK_TREE_GRID,
  PACK_TREE_PALETTE,
} from "./pixelArt";
import { FoilPack2DFallback } from "./FoilPack2DFallback";
import {
  isSfxMuted,
  loadSfxMutePref,
  playCardDealWhoosh,
  playCardFlipReveal,
  playRarityChargeCue,
  playSeamRarityPulse,
  playSnapUnlockFanfare,
  playTearTick,
  setSfxMuted,
} from "@/lib/sfx";
import { hasSeenTearGuide, markTearGuideSeen } from "@/lib/collection";
import type { PackSkinId } from "@/lib/packSkins";

interface FoilPack3DProps {
  cardSeed: CardSeed;
  lang: Lang;
  mode?: "pack" | "inspect";
  /** Optional 5-card array: tears the exact same 3D foil pack, slowly slides 5 real 3D cards out of the pack mouth, fans them into a 5-card stage, and lets the user flip each card in 3D! */
  multiCardSeeds?: CardSeed[];
  /** Map of slot index -> true for cards that were newly unlocked on flip (renders a top-right NEW badge on those cards) */
  multiNewSlots?: Record<number, boolean>;
  /** Increment to trigger automatic pack tear (used by 5-card auto-rip loop) */
  autoTearTrigger?: number;
  /** Increment to trigger staggered "Reveal All" in multi-card mode */
  revealAllTrigger?: number;
  /** Slightly snappier choreography cadence when auto-rip loop is active */
  autoPlayFast?: boolean;
  onUnlocked?: () => void;
  onCardInspect?: () => void;
  onMultiStageReady?: () => void;
  onMultiCardFlip?: (slotIndex: number, seed: CardSeed, fromRevealAll: boolean) => void;
  onMultiCardInspect?: (seed: CardSeed) => void;
  onMultiAllFlipped?: () => void;
  showNewPackButton?: boolean;
  onRequestNewPack?: () => void;
  height?: number | string;
  unlockBadgeText?: string | null;
  isNewUnlock?: boolean;
  unlockedAction?: React.ReactNode;
  /** Optional foil pack skin unlocked via Dex milestones */
  packSkin?: PackSkinId;
  /** Strip stage border, background, and HUD overlays so the 3D card floats cleanly inside RareCardSpotlight */
  transparentStage?: boolean;
}

// Reuse decoded art and static textures across pack instances.
const loadedArtCache = new Map<string, HTMLImageElement>();
const PACK_TITLE = { zh: "精灵卡包", en: "ELFPACK" } as const;
const PACK_TITLE_FONT = '60px "ElfPack UI Pixel"';
const PACK_TITLE_GLYPHS = PACK_TITLE.zh + PACK_TITLE.en;

interface PackSkinCanvasTheme {
  frontBg: [string, string, string, string];
  backBg: [string, string, string];
  checker: string;
  corner: string;
  cornerAccent: string;
  crimpGrad: [string, string, string];
  crimpBack: string;
  finGrad: [string, string, string, string];
  dashLine: string;
  panelGrad: [string, string];
  panelBorder: string;
  panelInnerBorder: string;
  subtitle: string;
  titleGrad: [string, string, string];
  pillBg: string;
  pillBorder: string;
  treeBoxBg: string;
  footerText: string;
  sealRing: string;
  sealCore: string;
  isRainbowBorder?: boolean;
}

const PACK_SKIN_THEMES: Record<PackSkinId, PackSkinCanvasTheme> = {
  classic: {
    frontBg: ["#C8251C", "#DF3528", "#9F1812", "#7A100B"],
    backBg: ["#9E1A13", "#B82118", "#75100B"],
    checker: "rgba(255, 224, 150, 0.085)",
    corner: "#145C36",
    cornerAccent: "#F2C14E",
    crimpGrad: ["#D98E38", "#A92219", "#6E110B"],
    crimpBack: "#8F1B14",
    finGrad: ["#7E130D", "#DF4A3A", "#F7D27A", "#8F1912"],
    dashLine: "#FFE28A",
    panelGrad: ["#123023", "#091A13"],
    panelBorder: "#F2C14E",
    panelInnerBorder: "rgba(255, 240, 180, 0.4)",
    subtitle: "#8FC4AA",
    titleGrad: ["#FFF5C2", "#F2C14E", "#C9891E"],
    pillBg: "#D93829",
    pillBorder: "#F2C14E",
    treeBoxBg: "#0E241A",
    footerText: "rgba(255, 240, 200, 0.86)",
    sealRing: "#F2C14E",
    sealCore: "#0D1F17",
  },
  aurora: {
    frontBg: ["#0D385C", "#196796", "#0D455E", "#071E36"],
    backBg: ["#0A2D4A", "#124E73", "#071C30"],
    checker: "rgba(165, 243, 252, 0.09)",
    corner: "#189674",
    cornerAccent: "#A5F3FC",
    crimpGrad: ["#7DD3FC", "#1B6B94", "#0A2A42"],
    crimpBack: "#104566",
    finGrad: ["#0B3452", "#2894BF", "#CFFAFE", "#0C3959"],
    dashLine: "#CCFBF1",
    panelGrad: ["#0B253A", "#061524"],
    panelBorder: "#7DD3FC",
    panelInnerBorder: "rgba(165, 243, 252, 0.45)",
    subtitle: "#86EFAC",
    titleGrad: ["#F0FDFF", "#93E5FF", "#38BDF8"],
    pillBg: "#0F766E",
    pillBorder: "#A5F3FC",
    treeBoxBg: "#091E30",
    footerText: "rgba(207, 250, 254, 0.88)",
    sealRing: "#7DD3FC",
    sealCore: "#081C2E",
  },
  obsidian: {
    frontBg: ["#23202B", "#312C3A", "#15141A", "#0B0B0F"],
    backBg: ["#1A1820", "#26232E", "#0C0B0F"],
    checker: "rgba(245, 197, 66, 0.09)",
    corner: "#8A5A08",
    cornerAccent: "#FFF2A6",
    crimpGrad: ["#F5C542", "#59431A", "#141216"],
    crimpBack: "#2B2418",
    finGrad: ["#1A1610", "#9E7216", "#FFF7BE", "#211C12"],
    dashLine: "#FFF2A6",
    panelGrad: ["#17140D", "#0B0907"],
    panelBorder: "#F5C542",
    panelInnerBorder: "rgba(255, 242, 166, 0.45)",
    subtitle: "#E5C16A",
    titleGrad: ["#FFFDF0", "#F5C542", "#B5790E"],
    pillBg: "#7C4E08",
    pillBorder: "#FFF2A6",
    treeBoxBg: "#12100B",
    footerText: "rgba(255, 242, 184, 0.9)",
    sealRing: "#F5C542",
    sealCore: "#12100C",
  },
  prism: {
    frontBg: ["#5A176E", "#8E2478", "#2B3A8C", "#0F294D"],
    backBg: ["#471259", "#691E6E", "#122647"],
    checker: "rgba(255, 255, 255, 0.085)",
    corner: "#0891B2",
    cornerAccent: "#FDE047",
    crimpGrad: ["#FF6B8B", "#6D28D9", "#1D4ED8"],
    crimpBack: "#4C1D95",
    finGrad: ["#7E22CE", "#EC4899", "#7DD3FC", "#312E81"],
    dashLine: "#FFF5B8",
    panelGrad: ["#1A0F2E", "#0C081A"],
    panelBorder: "#F472B6",
    panelInnerBorder: "rgba(125, 211, 252, 0.5)",
    subtitle: "#7DD3FC",
    titleGrad: ["#FFF5C2", "#FF8FA3", "#7DD3FC"],
    pillBg: "#BE185D",
    pillBorder: "#7DD3FC",
    treeBoxBg: "#130B24",
    footerText: "rgba(240, 232, 255, 0.9)",
    sealRing: "#F472B6",
    sealCore: "#150B26",
    isRainbowBorder: true,
  },
};

const staticCanvasCache: Partial<
  Record<string, {
    front: HTMLCanvasElement;
    back: HTMLCanvasElement;
    cardBack: HTMLCanvasElement;
    pixelTitle: boolean;
  }>
> = {};

function getStaticCanvases(lang: Lang, pixelTitle: boolean, skinId: PackSkinId = "classic") {
  const key = `${lang}:${skinId}`;
  let entry = staticCanvasCache[key];
  if (!entry) {
    entry = {
      front: makePackFrontTexture(lang, pixelTitle, skinId),
      back: makePackBackTexture(lang, skinId),
      cardBack: makeCardBackTexture(lang),
      pixelTitle,
    };
    staticCanvasCache[key] = entry;
  } else if (pixelTitle && !entry.pixelTitle) {
    entry.front = makePackFrontTexture(lang, true, skinId);
    entry.pixelTitle = true;
  }
  return entry;
}

function makePackFrontTexture(lang: Lang, pixelTitle: boolean, skinId: PackSkinId = "classic"): HTMLCanvasElement {
  const isZh = lang === "zh";
  const theme = PACK_SKIN_THEMES[skinId] ?? PACK_SKIN_THEMES.classic;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 768;
  const ctx = c.getContext("2d")!;

  const bg = ctx.createLinearGradient(0, 0, 512, 768);
  bg.addColorStop(0, theme.frontBg[0]);
  bg.addColorStop(0.45, theme.frontBg[1]);
  bg.addColorStop(0.85, theme.frontBg[2]);
  bg.addColorStop(1, theme.frontBg[3]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 768);

  ctx.fillStyle = theme.checker;
  for (let y = 80; y < 688; y += 24) {
    for (let x = 0; x < 512; x += 24) {
      if (((x + y) / 24) % 2 === 0) ctx.fillRect(x, y, 24, 24);
    }
  }

  ctx.fillStyle = theme.corner;
  ctx.beginPath();
  ctx.moveTo(0, 96);
  ctx.lineTo(150, 96);
  ctx.lineTo(0, 246);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = theme.cornerAccent;
  ctx.beginPath();
  ctx.moveTo(150, 96);
  ctx.lineTo(166, 96);
  ctx.lineTo(0, 262);
  ctx.lineTo(0, 246);
  ctx.closePath();
  ctx.fill();

  for (const [y0, h] of [
    [0, 108],
    [668, 100],
  ]) {
    const cg = ctx.createLinearGradient(0, y0, 0, y0 + h);
    cg.addColorStop(0, theme.crimpGrad[0]);
    cg.addColorStop(0.5, theme.crimpGrad[1]);
    cg.addColorStop(1, theme.crimpGrad[2]);
    ctx.fillStyle = cg;
    ctx.fillRect(0, y0, 512, h);
    for (let x = 0; x < 512; x += 10) {
      ctx.fillStyle = "rgba(255, 238, 195, 0.42)";
      ctx.fillRect(x, y0, 3, h);
      ctx.fillStyle = "rgba(18, 6, 12, 0.48)";
      ctx.fillRect(x + 5, y0, 4, h);
    }
    ctx.fillStyle = "#090D0B";
    ctx.fillRect(0, y0 === 0 ? y0 + h - 4 : y0, 512, 4);
  }

  ctx.strokeStyle = theme.dashLine;
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(12, 108);
  ctx.lineTo(500, 108);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "rgba(0,0,0,0.38)";
  ctx.fillRect(58, 174, 404, 434);
  const panel = ctx.createLinearGradient(0, 166, 0, 598);
  panel.addColorStop(0, theme.panelGrad[0]);
  panel.addColorStop(1, theme.panelGrad[1]);
  ctx.fillStyle = panel;
  ctx.fillRect(52, 166, 408, 434);
  if (theme.isRainbowBorder) {
    const rb = ctx.createLinearGradient(52, 166, 460, 600);
    rb.addColorStop(0, "#FF4D6D");
    rb.addColorStop(0.25, "#F5C542");
    rb.addColorStop(0.5, "#2CE8A2");
    rb.addColorStop(0.75, "#38BDF8");
    rb.addColorStop(1, "#A855F7");
    ctx.strokeStyle = rb;
  } else {
    ctx.strokeStyle = theme.panelBorder;
  }
  ctx.lineWidth = 7;
  ctx.strokeRect(52, 166, 408, 434);
  ctx.strokeStyle = theme.panelInnerBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(64, 178, 384, 410);

  ctx.fillStyle = theme.subtitle;
  ctx.font = isZh
    ? 'bold 20px "PingFang SC", "Hiragino Sans GB", sans-serif'
    : "bold 18px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText(isZh ? "2026 圣诞限定集换卡包" : "LIMITED HOLIDAY BOOSTER", 256, 218);

  ctx.fillStyle = "#070B09";
  ctx.font = pixelTitle
    ? PACK_TITLE_FONT
    : isZh
      ? '900 54px "PingFang SC", "Hiragino Sans GB", sans-serif'
      : "900 58px ui-monospace, monospace";
  ctx.fillText(PACK_TITLE[lang], 260, 286);
  const titleG = ctx.createLinearGradient(0, 232, 0, 286);
  titleG.addColorStop(0, theme.titleGrad[0]);
  titleG.addColorStop(0.5, theme.titleGrad[1]);
  titleG.addColorStop(1, theme.titleGrad[2]);
  ctx.fillStyle = titleG;
  ctx.fillText(PACK_TITLE[lang], 256, 282);

  ctx.fillStyle = theme.pillBg;
  ctx.fillRect(136, 302, 240, 32);
  ctx.strokeStyle = theme.pillBorder;
  ctx.lineWidth = 3;
  ctx.strokeRect(136, 302, 240, 32);
  ctx.fillStyle = "#FFFDF7";
  ctx.font = isZh ? '900 17px "PingFang SC", sans-serif' : "900 17px ui-monospace, monospace";
  ctx.fillText(isZh ? "全套 100 张 · 典藏第一弹" : "100 CARDS · SERIES 2026", 256, 324);

  ctx.fillStyle = theme.treeBoxBg;
  ctx.fillRect(166, 356, 180, 160);
  ctx.strokeStyle = theme.panelBorder;
  ctx.lineWidth = 5;
  ctx.strokeRect(166, 356, 180, 160);
  drawPixelGrid(ctx, PACK_TREE_GRID, PACK_TREE_PALETTE, 192, 372, 8);
  ctx.fillStyle = "#FFF8E7";
  [
    [182, 380],
    [324, 394],
    [186, 472],
    [318, 468],
    [212, 374],
    [298, 494],
  ].forEach(([x, y]) => ctx.fillRect(x, y, 6, 6));

  ctx.fillStyle = "#070D0A";
  ctx.fillRect(88, 536, 336, 38);
  ctx.strokeStyle = theme.panelInnerBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(88, 536, 336, 38);
  ctx.fillStyle = "#F7F1E1";
  ctx.font = isZh ? 'bold 18px "PingFang SC", sans-serif' : "bold 18px ui-monospace, monospace";
  ctx.fillText(isZh ? "内含 1 张像素闪卡 · 解锁入图鉴" : "1 HOLO CARD · COLLECT ALL 100", 256, 561);

  ctx.fillStyle = theme.footerText;
  ctx.font = isZh ? 'bold 16px "PingFang SC", sans-serif' : "bold 16px ui-monospace, monospace";
  ctx.fillText(isZh ? "圣诞精灵工坊出品  ★  ELFPACK" : "MERRY SHIPMAS 2026  ★  ELFPACK", 256, 642);
  return c;
}

function makePackBackTexture(lang: Lang, skinId: PackSkinId = "classic"): HTMLCanvasElement {
  const isZh = lang === "zh";
  const theme = PACK_SKIN_THEMES[skinId] ?? PACK_SKIN_THEMES.classic;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 768;
  const ctx = c.getContext("2d")!;

  const bg = ctx.createLinearGradient(0, 0, 512, 768);
  bg.addColorStop(0, theme.backBg[0]);
  bg.addColorStop(0.5, theme.backBg[1]);
  bg.addColorStop(1, theme.backBg[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 768);

  for (const [y0, h] of [
    [0, 108],
    [668, 100],
  ]) {
    ctx.fillStyle = theme.crimpBack;
    ctx.fillRect(0, y0, 512, h);
    for (let x = 0; x < 512; x += 10) {
      ctx.fillStyle = "rgba(255, 224, 165, 0.35)";
      ctx.fillRect(x, y0, 3, h);
      ctx.fillStyle = "rgba(20, 4, 8, 0.45)";
      ctx.fillRect(x + 5, y0, 4, h);
    }
  }
  const fin = ctx.createLinearGradient(226, 0, 290, 0);
  fin.addColorStop(0, "rgba(0,0,0,0.48)");
  fin.addColorStop(0.14, theme.finGrad[0]);
  fin.addColorStop(0.45, theme.finGrad[1]);
  fin.addColorStop(0.72, theme.finGrad[2]);
  fin.addColorStop(0.86, theme.finGrad[3]);
  fin.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = fin;
  ctx.fillRect(228, 108, 56, 560);

  ctx.fillStyle = "rgba(11, 23, 18, 0.85)";
  ctx.fillRect(28, 150, 184, 260);
  ctx.strokeStyle = theme.panelBorder;
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 150, 184, 260);
  ctx.fillStyle = theme.panelBorder;
  ctx.font = isZh ? '900 18px "PingFang SC", sans-serif' : "900 17px ui-monospace, monospace";
  ctx.textAlign = "left";
  ctx.fillText(isZh ? "100 张概率分布" : "100-CARD ODDS", 40, 184);
  ctx.fillStyle = "#F7F1E1";
  ctx.font = isZh ? 'bold 15px "PingFang SC", sans-serif' : "bold 15px ui-monospace, monospace";
  const odds = isZh
    ? ["UR  纯金 ...  1.0%", "SSR 玫瑰金 . 10.0%", "SR  白银 ... 28.0%", "N   青铜 ... 60.9%", "彩虹隐藏 ...  0.1%"]
    : ["UR  GOLD ...  1.0%", "SSR ROSE ... 10.0%", "SR  SILVR .. 28.0%", "N   BRONZ .. 60.9%", "RAINBOW ....  0.1%"];
  odds.forEach((l, i) => ctx.fillText(l, 42, 224 + i * 34));

  ctx.fillStyle = "rgba(11, 23, 18, 0.85)";
  ctx.fillRect(300, 150, 184, 260);
  ctx.strokeStyle = theme.panelBorder;
  ctx.lineWidth = 3;
  ctx.strokeRect(300, 150, 184, 260);
  ctx.fillStyle = theme.panelBorder;
  ctx.font = isZh ? '900 18px "PingFang SC", sans-serif' : "900 16px ui-monospace, monospace";
  ctx.fillText(isZh ? "工坊封装声明" : "PACK SPECS", 316, 184);
  ctx.fillStyle = "#D7D2C5";
  ctx.font = isZh ? 'bold 14px "PingFang SC", sans-serif' : "bold 13px ui-monospace, monospace";
  const rules = isZh
    ? ["• 0 登录即开即玩", "• 100 张精绘像素卡", "• 16 型圣诞人格测试", "• 重复卡可赠好友拆", "• 解锁自动收录图鉴", "• 2026 北极工坊出品"]
    : ["• 0 LOGIN REQUIRED", "• 100 PIXEL CARDS", "• 16 HOLIDAY MBTI", "• GIFT SPARE CARDS", "  IN 3D FOIL PACKS", "• AUTO-SAVED TO", "  100-CARD DEX"];
  rules.forEach((l, i) => ctx.fillText(l, 314, 220 + i * (isZh ? 29 : 26)));

  ctx.fillStyle = "#F7F1E1";
  ctx.fillRect(306, 466, 172, 114);
  ctx.fillStyle = "#121212";
  let bx = 320;
  [4, 2, 6, 2, 3, 5, 2, 2, 7, 3, 2, 4, 6, 2, 3, 2, 5, 3, 2, 6, 4, 2, 3, 5].forEach((w, i) => {
    if (i % 2 === 0) ctx.fillRect(bx, 480, w * 1.9, 68);
    bx += w * 1.9 + 2;
  });
  ctx.font = "bold 14px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText("2026-1225-ELFPACK", 392, 568);

  ctx.fillStyle = theme.sealRing;
  ctx.beginPath();
  ctx.arc(120, 522, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = theme.sealCore;
  ctx.beginPath();
  ctx.arc(120, 522, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = theme.sealRing;
  ctx.font = isZh ? '900 17px "PingFang SC", sans-serif' : "900 15px ui-monospace, monospace";
  ctx.fillText(isZh ? "正版" : "OFFICIAL", 120, 515);
  ctx.fillText(isZh ? "封缄" : "SEAL", 120, 539);
  return c;
}

function makeCardBackTexture(lang: Lang): HTMLCanvasElement {
  const isZh = lang === "zh";
  const c = document.createElement("canvas");
  // Power-Of-Two 1024x2048 enables WebGL1 trilinear mipmapping (LINEAR_MIPMAP_LINEAR) so scaled cards stay razor-sharp!
  c.width = 1024;
  c.height = 2048;
  const ctx = c.getContext("2d")!;
  ctx.scale(1024 / 512, 2048 / 720);

  ctx.fillStyle = "#0D241B";
  ctx.fillRect(0, 0, 512, 720);
  ctx.strokeStyle = "#F2C14E";
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, 472, 680);
  ctx.strokeStyle = "#D93829";
  ctx.lineWidth = 5;
  ctx.strokeRect(38, 38, 436, 644);
  ctx.fillStyle = "rgba(242, 193, 78, 0.08)";
  for (let y = 56; y < 660; y += 28) {
    for (let x = 56; x < 456; x += 28) {
      if (((x + y) / 28) % 2 === 0) ctx.fillRect(x, y, 28, 28);
    }
  }
  ctx.fillStyle = "#D93829";
  ctx.beginPath();
  ctx.arc(256, 360, 128, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#F2C14E";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = "#0F251C";
  ctx.beginPath();
  ctx.arc(256, 360, 108, 0, Math.PI * 2);
  ctx.fill();
  drawPixelGrid(ctx, PACK_TREE_GRID, PACK_TREE_PALETTE, 192, 290, 8);
  ctx.fillStyle = "#F2C14E";
  ctx.font = isZh ? '900 36px "PingFang SC", sans-serif' : "900 32px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText(isZh ? "精灵卡包" : "ELFPACK", 256, 174);
  ctx.font = isZh ? 'bold 19px "PingFang SC", sans-serif' : "bold 18px ui-monospace, monospace";
  ctx.fillStyle = "#8FC4AA";
  ctx.fillText(isZh ? "2026 圣诞百卡图鉴" : "100-CARD SERIES 2026", 256, 562);
  return c;
}

interface CardArtSource {
  img: HTMLImageElement;
  crop?: { sx: number; sy: number; sw: number; sh: number };
}

function makeCardFrontTexture(
  seed: CardSeed,
  lang: Lang,
  artSource?: CardArtSource | null,
  artPending = false
): HTMLCanvasElement {
  const isZh = lang === "zh";
  const dexCard = resolveCardFromSeed(seed);
  const rMeta = RARITY_LABELS[dexCard.rarity];

  const c = document.createElement("canvas");
  // Power-Of-Two 1024x2048 enables WebGL1 trilinear mipmapping (LINEAR_MIPMAP_LINEAR) so scaled cards stay razor-sharp!
  c.width = 1024;
  c.height = 2048;
  const ctx = c.getContext("2d")!;
  ctx.scale(1024 / 512, 2048 / 720);

  // 5-Tier Metallic & Prismatic Rainbow Outer Frame
  const fg = ctx.createLinearGradient(0, 0, 512, 720);
  if (dexCard.rarity === "NAUGHTY") {
    // Hidden Secret Card: Prismatic Rainbow Holo Border!
    fg.addColorStop(0.0, "#FF4D6D");
    fg.addColorStop(0.2, "#FFB703");
    fg.addColorStop(0.4, "#2CE8A2");
    fg.addColorStop(0.62, "#38BDF8");
    fg.addColorStop(0.82, "#A855F7");
    fg.addColorStop(1.0, "#FF4D6D");
  } else if (dexCard.rarity === "UR") {
    // 24K Royal Pure Gold Card!
    fg.addColorStop(0.0, "#8F5E08");
    fg.addColorStop(0.25, "#F5C542");
    fg.addColorStop(0.5, "#FFF7BE");
    fg.addColorStop(0.75, "#E39F12");
    fg.addColorStop(1.0, "#8A5A06");
  } else if (dexCard.rarity === "SSR") {
    // Gleaming Rose-Gold Card!
    fg.addColorStop(0.0, "#9E4638");
    fg.addColorStop(0.32, "#F4A28C");
    fg.addColorStop(0.55, "#FFE3D8");
    fg.addColorStop(0.82, "#D66C4E");
    fg.addColorStop(1.0, "#87382B");
  } else if (dexCard.rarity === "SR") {
    // Polished Silver Card!
    fg.addColorStop(0.0, "#5B6878");
    fg.addColorStop(0.3, "#DCE4EE");
    fg.addColorStop(0.52, "#FFFFFF");
    fg.addColorStop(0.76, "#94A3B8");
    fg.addColorStop(1.0, "#475569");
  } else {
    // Burnished Bronze / Copper Card!
    fg.addColorStop(0.0, "#703E1A");
    fg.addColorStop(0.35, "#C87D4B");
    fg.addColorStop(0.58, "#E8B080");
    fg.addColorStop(1.0, "#7C451E");
  }
  ctx.fillStyle = fg;
  ctx.fillRect(0, 0, 512, 720);

  // Subtle metallic bevel corner accents on UR / NAUGHTY
  if (dexCard.rarity === "UR" || dexCard.rarity === "NAUGHTY") {
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, 496, 704);
  }

  ctx.fillStyle = "#F7F1E1";
  ctx.fillRect(22, 22, 468, 676);
  ctx.strokeStyle = "#0B0F0D";
  ctx.lineWidth = 6;
  ctx.strokeRect(22, 22, 468, 676);

  ctx.fillStyle = "#575246";
  ctx.font = "bold 20px ui-monospace, monospace";
  ctx.textAlign = "left";
  ctx.fillText(dexCard.cardNo, 44, 64);

  const badgeW = isZh ? 132 : 112;
  const badgeX = 468 - badgeW;
  if (dexCard.rarity === "NAUGHTY") {
    const bg = ctx.createLinearGradient(badgeX, 36, badgeX + badgeW, 74);
    bg.addColorStop(0, "#FF4D6D");
    bg.addColorStop(0.5, "#F5C542");
    bg.addColorStop(1, "#38BDF8");
    ctx.fillStyle = bg;
  } else if (dexCard.rarity === "UR") {
    ctx.fillStyle = "#F5C542";
  } else if (dexCard.rarity === "SSR") {
    ctx.fillStyle = "#F4A28C";
  } else if (dexCard.rarity === "SR") {
    ctx.fillStyle = "#CBD5E1";
  } else {
    ctx.fillStyle = "#C87D4B";
  }
  ctx.fillRect(badgeX, 36, badgeW, 38);
  ctx.strokeStyle = "#0B0F0D";
  ctx.lineWidth = 4;
  ctx.strokeRect(badgeX, 36, badgeW, 38);
  ctx.fillStyle = dexCard.rarity === "N" ? "#FFFDF7" : "#0D1117";
  ctx.font = isZh ? '900 19px "PingFang SC", sans-serif' : "900 21px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText(isZh ? rMeta.zh : rMeta.en, badgeX + badgeW / 2, 62);

  // Composed 100-card pixel scene window (0ms from preloaded 100-card atlas or cached bespoke art)
  if (artSource) {
    ctx.imageSmoothingEnabled = false;
    if (artSource.crop) {
      const { sx, sy, sw, sh } = artSource.crop;
      ctx.drawImage(artSource.img, sx, sy, sw, sh, 42, 92, 428, 300);
    } else {
      ctx.drawImage(artSource.img, 42, 92, 428, 300);
    }
    ctx.imageSmoothingEnabled = true;
  } else if (artPending) {
    // Clean silent dark-sky backdrop only for the brief first-load millisecond — never show loading text or a wrong sprite!
    const grad = ctx.createLinearGradient(42, 92, 42, 392);
    grad.addColorStop(0, "#0A1B14");
    grad.addColorStop(1, "#132D22");
    ctx.fillStyle = grad;
    ctx.fillRect(42, 92, 428, 300);
  } else {
    drawComposedSceneToCanvas(ctx, dexCard.visual, 42, 92, 428, 300);
  }
  ctx.strokeStyle = "#0B0F0D";
  ctx.lineWidth = 6;
  ctx.strokeRect(42, 92, 428, 300);

  // Draw right-aligned tag first so title auto-scales cleanly and NEVER collides with #tag
  const tagText = isZh ? dexCard.tagZh : dexCard.tagEn;
  ctx.fillStyle = "#1E7F4B";
  ctx.font = isZh ? 'bold 18px "PingFang SC", sans-serif' : "bold 15px ui-monospace, monospace";
  const tagWidth = ctx.measureText(tagText).width;
  ctx.textAlign = "right";
  ctx.fillText(tagText, 466, 442);

  const titleText = isZh ? dexCard.nameZh : dexCard.nameEn;
  const maxTitleWidth = Math.max(180, 466 - 44 - tagWidth - 14);
  let titleSize = isZh ? 30 : 28;
  const setTitleFont = (sz: number) => {
    ctx.font = isZh
      ? `900 ${sz}px "PingFang SC", "Hiragino Sans GB", sans-serif`
      : `900 ${sz}px -apple-system, BlinkMacSystemFont, sans-serif`;
  };
  setTitleFont(titleSize);
  while (titleSize > 18 && ctx.measureText(titleText).width > maxTitleWidth) {
    titleSize -= 1;
    setTitleFont(titleSize);
  }
  ctx.fillStyle = "#141614";
  ctx.textAlign = "left";
  ctx.fillText(titleText, 44, 444);

  ctx.fillStyle = "#0B0F0D";
  ctx.fillRect(44, 458, 424, 4);

  const statRows: [string, number, string, number, number][] = [
    [isZh ? "暖意 WARMTH" : "WARMTH", dexCard.stats.warm, "#D93829", 44, 492],
    [isZh ? "整活 CHAOS" : "CHAOS", dexCard.stats.chaos, "#E84A7F", 266, 492],
    [isZh ? "品位 TASTE" : "TASTE", dexCard.stats.taste, "#1E7F4B", 44, 546],
    [isZh ? "欧气 LUCK" : "LUCK", dexCard.stats.luck, "#E3A824", 266, 546],
  ];
  statRows.forEach(([lbl, v, col, x, y]) => {
    ctx.fillStyle = "#3E3B33";
    ctx.font = isZh ? 'bold 15px "PingFang SC", sans-serif' : "bold 16px ui-monospace, monospace";
    ctx.fillText(lbl, x, y);
    ctx.textAlign = "right";
    ctx.font = "bold 16px ui-monospace, monospace";
    ctx.fillText(String(v * 12), x + 200, y);
    ctx.textAlign = "left";
    ctx.fillStyle = "#E2DAC6";
    ctx.fillRect(x, y + 8, 200, 18);
    ctx.strokeStyle = "#0B0F0D";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y + 8, 200, 18);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i < v ? col : "#CFC6B0";
      ctx.fillRect(x + 4 + i * 24, y + 11, 20, 12);
    }
  });

  ctx.fillStyle = "#EDE5D0";
  ctx.fillRect(44, 592, 424, 68);
  ctx.strokeStyle = "#0B0F0D";
  ctx.lineWidth = 3;
  ctx.strokeRect(44, 592, 424, 68);
  ctx.fillStyle = "#26241F";
  const quote = isZh ? `「${dexCard.quoteZh}」` : `"${dexCard.quoteEn}"`;
  const quoteFontFamily = isZh
    ? '"PingFang SC", "Hiragino Sans GB", sans-serif'
    : "-apple-system, BlinkMacSystemFont, sans-serif";
  const fittedQuote = fitWrappedText(
    quote,
    396,
    56,
    isZh ? [16, 15, 14, 13, 12] : [15, 14, 13, 12, 11],
    isZh ? 1.38 : 1.32,
    (sz, s) => {
      ctx.font = `bold ${sz}px ${quoteFontFamily}`;
      return ctx.measureText(s).width;
    }
  );
  ctx.font = `bold ${fittedQuote.fontSize}px ${quoteFontFamily}`;
  const blockH =
    fittedQuote.fontSize + (Math.max(1, fittedQuote.lines.length) - 1) * fittedQuote.lineHeight;
  const startBaselineY = 592 + Math.round((68 - blockH) / 2 + fittedQuote.fontSize * 0.84);
  fittedQuote.lines.forEach((line, idx) =>
    ctx.fillText(line, 58, startBaselineY + idx * fittedQuote.lineHeight)
  );

  ctx.fillStyle = "#6B6556";
  ctx.font = isZh ? 'bold 14px "PingFang SC", sans-serif' : "bold 14px ui-monospace, monospace";
  ctx.fillText(
    isZh ? `ELFPACK · 图鉴 #${String(dexCard.id).padStart(3, "0")}/100` : `ELFPACK · DEX #${String(dexCard.id).padStart(3, "0")}/100`,
    44,
    684
  );
  return c;
}

function mat4Perspective(fov: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(fov / 2);
  const nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function mat4Mul(a: Float32Array, b: Float32Array) {
  const o = new Float32Array(16);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
    }
  }
  return o;
}
function mat4Translate(x: number, y: number, z: number) {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
}
function mat4RotY(a: number) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
}
function mat4RotX(a: number) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
}

const PACK_W = 1.48;
const PACK_H = 2.22;
const TEAR_V = 0.141;
const TEAR_Y = (0.5 - TEAR_V) * PACK_H;
const COLS = 44;
const ROWS_TOP = 10;
const ROWS_BOT = 36;
const SNAP_THRESHOLD = 0.82;

function puffZ(u: number, v: number) {
  const crimpTop = 0.135;
  const crimpBot = 0.875;
  let yEnv = 0;
  if (v > crimpTop && v < crimpBot) {
    const t = (v - crimpTop) / (crimpBot - crimpTop);
    yEnv = Math.pow(Math.sin(Math.PI * t), 0.42);
  }
  const xEnv = Math.pow(Math.sin(Math.PI * u), 0.42);
  const crimpWave = v <= crimpTop || v >= crimpBot ? Math.sin(u * Math.PI * 52) * 0.005 : 0;
  return 0.068 * xEnv * yEnv + crimpWave;
}

function evalPackVertex(u: number, v: number, side: number, isTop: boolean, tearP: number, snapFly: number) {
  const xBase = (u - 0.5) * PACK_W;
  const yBase = (0.5 - v) * PACK_H;
  let z = puffZ(u, v) * side;
  let x = xBase;
  let y = yBase;

  if (!isTop && v < TEAR_V + 0.16 && tearP > 0.01) {
    const leftRatio = Math.max(0, Math.min(1, (tearP - u) / Math.max(0.08, tearP)));
    const lipFalloff = Math.max(0, 1 - (v - TEAR_V) / 0.16);
    const openAmount = Math.pow(leftRatio, 0.7) * Math.pow(lipFalloff, 1.5) * Math.min(1, tearP * 1.25);
    z += side * openAmount * 0.095;
    if (Math.abs(v - TEAR_V) < 0.001 && u < tearP) y += Math.sin(u * 130.0) * 0.013;
  }

  if (isTop) {
    const effP = snapFly > 0 ? 1.0 : tearP;
    if (u < effP && effP > 0.001) {
      const d = effP - u;
      const bendAngle = Math.min(1.9, d * 2.35);
      y += Math.pow(d, 1.35) * 0.56 + Math.sin(bendAngle) * (TEAR_V - v) * 0.24;
      z += Math.pow(d, 1.35) * 0.68 * (1 + (TEAR_V - v) * 2.4) + (TEAR_V - v) * d * 0.55;
      x += Math.pow(d, 1.6) * 0.22;
      if (Math.abs(v - TEAR_V) < 0.001) y += Math.sin(u * 130.0) * 0.013;
    }
    if (snapFly > 0) {
      x += snapFly * 2.1;
      y += snapFly * 1.35;
      z += snapFly * 0.75;
    }
  }
  return [x, y, z] as const;
}

function buildGridMesh(vStart: number, vEnd: number, rows: number, side: number, isTop: boolean, tearP: number, snapFly: number) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rows; r++) {
    const v = vStart + (vEnd - vStart) * (r / rows);
    for (let c = 0; c <= COLS; c++) {
      const u = c / COLS;
      const [x, y, z] = evalPackVertex(u, v, side, isTop, tearP, snapFly);
      positions.push(x, y, z);
      uvs.push(side > 0 ? u : 1 - u, v);
    }
  }

  const stride = COLS + 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      const a = r * stride + c;
      const b = a + 1;
      const d = (r + 1) * stride + c;
      const e = d + 1;
      if (side > 0) indices.push(a, d, b, b, d, e);
      else indices.push(a, b, d, b, e, d);
    }
  }

  const normals = new Float32Array(positions.length);
  for (let i = 0; i < indices.length; i += 3) {
    const i0 = indices[i] * 3;
    const i1 = indices[i + 1] * 3;
    const i2 = indices[i + 2] * 3;
    const ax = positions[i1] - positions[i0];
    const ay = positions[i1 + 1] - positions[i0 + 1];
    const az = positions[i1 + 2] - positions[i0 + 2];
    const bx = positions[i2] - positions[i0];
    const by = positions[i2 + 1] - positions[i0 + 1];
    const bz = positions[i2 + 2] - positions[i0 + 2];
    const nx = ay * bz - az * by;
    const ny = az * bx - ax * bz;
    const nz = ax * by - ay * bx;
    normals[i0] += nx;
    normals[i0 + 1] += ny;
    normals[i0 + 2] += nz;
    normals[i1] += nx;
    normals[i1 + 1] += ny;
    normals[i1 + 2] += nz;
    normals[i2] += nx;
    normals[i2 + 1] += ny;
    normals[i2 + 2] += nz;
  }
  for (let i = 0; i < normals.length; i += 3) {
    const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    normals[i] /= len;
    normals[i + 1] /= len;
    normals[i + 2] /= len;
  }

  return {
    pos: new Float32Array(positions),
    norm: normals,
    uv: new Float32Array(uvs),
    idx: new Uint16Array(indices),
  };
}

function buildCardFace(centerY: number, scale: number, isFront: boolean) {
  const w = 1.24 * scale;
  const h = 1.74 * scale;
  const z = isFront ? 0.004 : -0.004;
  const pos = isFront
    ? new Float32Array([-w / 2, centerY + h / 2, z, w / 2, centerY + h / 2, z, -w / 2, centerY - h / 2, z, w / 2, centerY - h / 2, z])
    : new Float32Array([w / 2, centerY + h / 2, z, -w / 2, centerY + h / 2, z, w / 2, centerY - h / 2, z, -w / 2, centerY - h / 2, z]);
  const nz = isFront ? 1 : -1;
  const norm = new Float32Array([0, 0, nz, 0, 0, nz, 0, 0, nz, 0, 0, nz]);
  const uv = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);
  const idx = new Uint16Array([0, 2, 1, 1, 2, 3]);
  return { pos, norm, uv, idx };
}

function easeOutCubic(x: number) {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
}
function easeInOutQuad(x: number) {
  const t = Math.max(0, Math.min(1, x));
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function projectToScreen(vp: Float32Array, wx: number, wy: number, wz: number): { nx: number; ny: number } {
  const cx = vp[0] * wx + vp[4] * wy + vp[8] * wz + vp[12];
  const cy = vp[1] * wx + vp[5] * wy + vp[9] * wz + vp[13];
  const cw = vp[3] * wx + vp[7] * wy + vp[11] * wz + vp[15];
  const invW = Math.abs(cw) > 1e-5 ? 1 / cw : 1;
  return {
    nx: cx * invW * 0.5 + 0.5,
    ny: 0.5 - cy * invW * 0.5,
  };
}

export function FoilPack3D({
  cardSeed,
  lang,
  mode = "pack",
  multiCardSeeds,
  multiNewSlots,
  autoTearTrigger = 0,
  revealAllTrigger = 0,
  autoPlayFast = false,
  onUnlocked,
  onCardInspect,
  onMultiStageReady,
  onMultiCardFlip,
  onMultiCardInspect,
  onMultiAllFlipped,
  showNewPackButton = false,
  onRequestNewPack,
  height = 490,
  unlockBadgeText = null,
  isNewUnlock = false,
  unlockedAction,
  packSkin = "classic",
  transparentStage = false,
}: FoilPack3DProps) {
  const isMultiMode = Boolean(multiCardSeeds && multiCardSeeds.length === 5 && mode === "pack");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const seamGuideRef = useRef<HTMLDivElement | null>(null);
  const seamGlowRef = useRef<HTMLDivElement | null>(null);
  const flashRef = useRef<HTMLDivElement | null>(null);
  const raysRef = useRef<HTMLDivElement | null>(null);
  const sparksRef = useRef<HTMLDivElement | null>(null);
  const newBadgeRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null, null]);

  const [tearPct, setTearPct] = useState(mode === "inspect" ? 100 : 0);
  const [rotDeg, setRotDeg] = useState(347);
  const [unlocked, setUnlocked] = useState(mode === "inspect");
  const [multiReady, setMultiReady] = useState(false);
  const [multiFlippedCount, setMultiFlippedCount] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showTearGuide, setShowTearGuide] = useState(false);
  const [webglUnsupported, setWebglUnsupported] = useState(false);
  const showTearGuideRef = useRef(false);
  showTearGuideRef.current = showTearGuide;

  const langRef = useRef<Lang>(lang);
  langRef.current = lang;
  const packSkinRef = useRef<PackSkinId>(packSkin);
  packSkinRef.current = packSkin;
  const onUnlockedRef = useRef(onUnlocked);
  onUnlockedRef.current = onUnlocked;
  const onCardInspectRef = useRef(onCardInspect);
  onCardInspectRef.current = onCardInspect;
  const onMultiStageReadyRef = useRef(onMultiStageReady);
  onMultiStageReadyRef.current = onMultiStageReady;
  const onMultiCardFlipRef = useRef(onMultiCardFlip);
  onMultiCardFlipRef.current = onMultiCardFlip;
  const onMultiCardInspectRef = useRef(onMultiCardInspect);
  onMultiCardInspectRef.current = onMultiCardInspect;
  const onMultiAllFlippedRef = useRef(onMultiAllFlipped);
  onMultiAllFlippedRef.current = onMultiAllFlipped;
  const multiSeedsRef = useRef<CardSeed[] | undefined>(multiCardSeeds);
  multiSeedsRef.current = multiCardSeeds;
  const multiNewSlotsRef = useRef<Record<number, boolean> | undefined>(multiNewSlots);
  multiNewSlotsRef.current = multiNewSlots;
  const autoPlayFastRef = useRef<boolean>(autoPlayFast);
  autoPlayFastRef.current = autoPlayFast;

  const controllerRef = useRef<{
    spinToBack: () => void;
    toggleZoom: () => void;
    autoTear: () => void;
    revealAllMulti: () => void;
    reset: () => void;
    setPackSkin: (skinId: PackSkinId) => void;
    syncCard: (nextSeed: CardSeed, nextLang: Lang, resetPack: boolean, nextMultiSeeds?: CardSeed[]) => void;
  } | null>(null);

  const dexCard = resolveCardFromSeed(cardSeed);
  const rMeta = RARITY_LABELS[dexCard.rarity];
  const isHighRarity = dexCard.rarity === "SSR" || dexCard.rarity === "UR" || dexCard.rarity === "NAUGHTY";

  const cardSeedRef = useRef<CardSeed>(cardSeed);
  cardSeedRef.current = cardSeed;
  const dexCardRef = useRef(dexCard);
  dexCardRef.current = dexCard;
  const isHighRarityRef = useRef(isHighRarity);
  isHighRarityRef.current = isHighRarity;
  const prevCardSeedRef = useRef<CardSeed>(cardSeed);
  const prevMultiSeedsRef = useRef<CardSeed[] | undefined>(multiCardSeeds);
  const prevLangRef = useRef<Lang>(lang);
  const prevPackSkinRef = useRef<PackSkinId>(packSkin);
  const prevAutoTearRef = useRef<number>(autoTearTrigger);
  const prevRevealAllRef = useRef<number>(revealAllTrigger);

  useEffect(() => {
    setMuted(loadSfxMutePref());
    const shouldShow = !hasSeenTearGuide();
    showTearGuideRef.current = shouldShow;
    setShowTearGuide(shouldShow);
  }, []);

  const toggleMute = () => {
    const next = !isSfxMuted();
    setSfxMuted(next);
    setMuted(next);
  };

  useEffect(() => {
    if (webglUnsupported) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl", { antialias: true, alpha: true });
    } catch {
      gl = null;
    }
    if (!gl) {
      setWebglUnsupported(true);
      return;
    }

    const vsSrc = `
      attribute vec3 aPos;
      attribute vec3 aNorm;
      attribute vec2 aUv;
      uniform mat4 uMVP;
      uniform mat4 uModel;
      varying vec3 vNorm;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      varying vec2 vUv;
      void main() {
        vec4 wp = uModel * vec4(aPos, 1.0);
        vWorldPos = wp.xyz;
        vLocalPos = aPos;
        vNorm = normalize(mat3(uModel) * aNorm);
        vUv = aUv;
        gl_Position = uMVP * vec4(aPos, 1.0);
      }
    `;

    const fsSrc = `
      precision mediump float;
      uniform sampler2D uTex;
      uniform float uMetallic;
      uniform float uHolo;
      uniform float uIsInner;
      uniform float uHasCrimp;
      uniform float uAlpha;
      uniform float uClipMinY;
      uniform float uWhiteGlow;
      uniform float uIsCardFace;
      uniform vec3 uCamPos;
      varying vec3 vNorm;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      varying vec2 vUv;

      vec3 rainbow(float t) {
        return 0.55 + 0.45 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
      }

      void main() {
        if (vLocalPos.y < uClipMinY) discard;

        vec3 N = normalize(vNorm);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(uCamPos - vWorldPos);

        float crimpRipple = (uHasCrimp > 0.5 && (vUv.y < 0.14 || vUv.y > 0.87))
          ? sin(vUv.x * 165.0) * 0.22 : 0.0;
        N = normalize(N + vec3(crimpRipple, 0.0, 0.0));

        vec3 baseCol = uIsInner > 0.5
          ? vec3(0.76, 0.82, 0.86) * (0.85 + 0.15 * sin(vUv.x * 90.0))
          : texture2D(uTex, vUv).rgb;

        vec3 L1 = normalize(vec3(1.4, 1.8, 2.6));
        vec3 L2 = normalize(vec3(-2.1, 0.7, 1.5));
        vec3 L3 = normalize(vec3(0.0, -1.6, 1.2));

        float diff1 = max(dot(N, L1), 0.0);
        float diff2 = max(dot(N, L2), 0.0);
        float diff3 = max(dot(N, L3), 0.0);

        vec3 H1 = normalize(L1 + V);
        vec3 H2 = normalize(L2 + V);
        float spec1 = pow(max(dot(N, H1), 0.0), mix(18.0, 48.0, uMetallic));
        float spec2 = pow(max(dot(N, H2), 0.0), 26.0);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

        vec3 lit = baseCol * (0.36 + 0.60 * diff1 + 0.26 * diff2 + 0.14 * diff3);
        vec3 foilSpec = mix(vec3(1.0, 0.96, 0.88), baseCol * 1.45 + vec3(0.35), uMetallic * 0.55);

        if (uIsCardFace > 0.5) {
          // Keep rich metallic/holo shimmer on the 5-tier outer border, while keeping inner paper & ink crisp and glare-free!
          float borderX = step(vUv.x, 0.052) + step(0.948, vUv.x);
          float borderY = step(vUv.y, 0.038) + step(0.962, vUv.y);
          float isBorder = clamp(borderX + borderY, 0.0, 1.0);
          float luma = dot(baseCol, vec3(0.299, 0.587, 0.114));
          float inkGuard = smoothstep(0.18, 0.62, luma);

          // Balanced flat-friendly diffuse on paper face so dark headers & quotes never wash out on outer slots
          vec3 paperLit = baseCol * (0.72 + 0.24 * diff1 + 0.10 * diff2 + 0.05 * diff3);
          lit = mix(paperLit, lit, isBorder);

          float specScale = mix(0.11 * inkGuard, 0.45 + uMetallic * 0.62, isBorder);
          float spec2Scale = mix(0.05 * inkGuard, 0.22 + uMetallic * 0.34, isBorder);
          float holoFresnel = mix(0.06, 0.16 + uHolo * 0.48, isBorder);
          float holoSpec = mix(0.08 * inkGuard, uHolo * 0.55, isBorder);

          lit += foilSpec * spec1 * specScale;
          lit += vec3(0.68, 0.90, 1.0) * spec2 * spec2Scale;
          vec3 holoCol = rainbow(dot(N, V) * 1.8 + vUv.x * 0.7 + vUv.y * 0.5);
          lit += holoCol * fresnel * holoFresnel;
          lit += holoCol * spec1 * holoSpec;
        } else {
          lit += foilSpec * spec1 * (0.45 + uMetallic * 0.65);
          lit += vec3(0.68, 0.90, 1.0) * spec2 * (0.22 + uMetallic * 0.35);

          vec3 holoCol = rainbow(dot(N, V) * 1.8 + vUv.x * 0.7 + vUv.y * 0.5);
          lit += holoCol * fresnel * (0.14 + uHolo * 0.48);
          lit += holoCol * spec1 * uHolo * 0.55;
        }

        lit = mix(lit, vec3(1.0, 0.99, 0.94), uWhiteGlow);
        gl_FragColor = vec4(lit, uAlpha);
      }
    `;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const locPos = gl.getAttribLocation(prog, "aPos");
    const locNorm = gl.getAttribLocation(prog, "aNorm");
    const locUv = gl.getAttribLocation(prog, "aUv");
    const uMVP = gl.getUniformLocation(prog, "uMVP");
    const uModel = gl.getUniformLocation(prog, "uModel");
    const uTex = gl.getUniformLocation(prog, "uTex");
    const uMetallic = gl.getUniformLocation(prog, "uMetallic");
    const uHolo = gl.getUniformLocation(prog, "uHolo");
    const uIsInner = gl.getUniformLocation(prog, "uIsInner");
    const uHasCrimp = gl.getUniformLocation(prog, "uHasCrimp");
    const uAlpha = gl.getUniformLocation(prog, "uAlpha");
    const uClipMinY = gl.getUniformLocation(prog, "uClipMinY");
    const uWhiteGlow = gl.getUniformLocation(prog, "uWhiteGlow");
    const uIsCardFace = gl.getUniformLocation(prog, "uIsCardFace");
    const uCamPos = gl.getUniformLocation(prog, "uCamPos");

    const anisoExt =
      gl.getExtension("EXT_texture_filter_anisotropic") ||
      gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic") ||
      gl.getExtension("MOZ_EXT_texture_filter_anisotropic");
    const maxAniso = anisoExt ? Math.min(8, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0;

    const uploadTex = (src: HTMLCanvasElement, useMipmap = false) => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        useMipmap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (anisoExt && maxAniso > 1) {
        gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      if (useMipmap) {
        gl.generateMipmap(gl.TEXTURE_2D);
      }
      return t;
    };

    type LangTexSet = {
      front: WebGLTexture;
      back: WebGLTexture;
      cardBack: WebGLTexture;
      cardFront: WebGLTexture;
      multiFront: WebGLTexture[];
      skinId: PackSkinId;
    };

    const initDynamicCardTex = (): WebGLTexture => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (anisoExt && maxAniso > 1) {
        gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
      }
      return tex;
    };

    const texSets: Partial<Record<Lang, LangTexSet>> = {};
    let pixelTitle = document.fonts.check(PACK_TITLE_FONT, PACK_TITLE_GLYPHS);
    const applySkinToTexSet = (targetLang: Lang, textures: LangTexSet, skinId: PackSkinId) => {
      const sc = getStaticCanvases(targetLang, pixelTitle, skinId);
      gl.bindTexture(gl.TEXTURE_2D, textures.front);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sc.front);
      gl.bindTexture(gl.TEXTURE_2D, textures.back);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sc.back);
      textures.skinId = skinId;
    };
    const ensureLangTexSet = (targetLang: Lang): LangTexSet => {
      const skinId = packSkinRef.current;
      let existing = texSets[targetLang];
      if (!existing) {
        const sc = getStaticCanvases(targetLang, pixelTitle, skinId);
        existing = {
          front: uploadTex(sc.front, false),
          back: uploadTex(sc.back, false),
          cardBack: uploadTex(sc.cardBack, true),
          cardFront: initDynamicCardTex(),
          multiFront: [
            initDynamicCardTex(),
            initDynamicCardTex(),
            initDynamicCardTex(),
            initDynamicCardTex(),
            initDynamicCardTex(),
          ],
          skinId,
        };
        texSets[targetLang] = existing;
      } else if (existing.skinId !== skinId) {
        applySkinToTexSet(targetLang, existing, skinId);
      }
      return existing;
    };

    let disposed = false;
    let loadGeneration = 0;

    if (!pixelTitle) {
      // Update the pack texture in place when the web font arrives.
      void document.fonts.load(PACK_TITLE_FONT, PACK_TITLE_GLYPHS).then((faces) => {
        if (disposed || faces.length === 0) return;
        pixelTitle = true;
        for (const targetLang of ["zh", "en"] as const) {
          const textures = texSets[targetLang];
          if (!textures) continue;
          const { front } = getStaticCanvases(targetLang, true, textures.skinId);
          gl.bindTexture(gl.TEXTURE_2D, textures.front);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, front);
        }
      }, () => {
        // The pack already has a texture drawn with the system font.
      });
    }

    const uploadCardFrontToTex = (
      tex: WebGLTexture,
      seed: CardSeed,
      targetLang: Lang,
      source: CardArtSource | null,
      artPending: boolean
    ) => {
      if (disposed) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        makeCardFrontTexture(seed, targetLang, source, artPending)
      );
      gl.generateMipmap(gl.TEXTURE_2D);
    };

    const uploadCardFrontForLang = (
      seed: CardSeed,
      targetLang: Lang,
      source: CardArtSource | null,
      artPending: boolean
    ) => {
      const set = ensureLangTexSet(targetLang);
      uploadCardFrontToTex(set.cardFront, seed, targetLang, source, artPending);
    };

    const loadSingleSeedIntoTex = (
      seed: CardSeed,
      targetLang: Lang,
      gen: number,
      getTargetTex: (l: Lang) => WebGLTexture
    ) => {
      const bespokeUrl = getBespokeCardArtUrl(seed.cardId);
      const cachedFullArt = bespokeUrl ? loadedArtCache.get(bespokeUrl) ?? null : null;
      const cachedAtlas = bespokeUrl ? getLoadedCardAtlas() : null;
      const initialArtSource: CardArtSource | null = cachedFullArt
        ? { img: cachedFullArt }
        : cachedAtlas
          ? { img: cachedAtlas, crop: getCardAtlasRect(seed.cardId) }
          : null;
      const artPending = Boolean(bespokeUrl && !initialArtSource);

      uploadCardFrontToTex(getTargetTex(targetLang), seed, targetLang, initialArtSource, artPending);

      let upgradedToFull = Boolean(cachedFullArt);
      if (bespokeUrl && !cachedFullArt) {
        if (!initialArtSource) {
          void preloadCardAtlas().then((atlas) => {
            if (disposed || gen !== loadGeneration || upgradedToFull || !atlas) return;
            const curLang = langRef.current;
            uploadCardFrontToTex(
              getTargetTex(curLang),
              seed,
              curLang,
              { img: atlas, crop: getCardAtlasRect(seed.cardId) },
              false
            );
          });
        }

        const scheduleUpgrade = () => {
          if (disposed || gen !== loadGeneration) return;
          const img = new Image();
          img.crossOrigin = "anonymous";
          const commitFull = () => {
            if (disposed || gen !== loadGeneration) return;
            loadedArtCache.set(bespokeUrl, img);
            upgradedToFull = true;
            const curLang = langRef.current;
            uploadCardFrontToTex(getTargetTex(curLang), seed, curLang, { img }, false);
          };
          img.onload = () => {
            if (typeof img.decode === "function") {
              img.decode().then(commitFull, commitFull);
            } else {
              commitFull();
            }
          };
          img.onerror = () => {
            if (!disposed && gen === loadGeneration && !initialArtSource && !getLoadedCardAtlas()) {
              const curLang = langRef.current;
              uploadCardFrontToTex(getTargetTex(curLang), seed, curLang, null, false);
            }
          };
          img.src = bespokeUrl;
        };

        if (initialArtSource) {
          const ric = (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
          if (ric) ric(scheduleUpgrade);
          else setTimeout(scheduleUpgrade, 180);
        } else {
          scheduleUpgrade();
        }
      }
    };

    const loadCardTextures = (seed: CardSeed, targetLang: Lang, nextMultiSeeds?: CardSeed[]) => {
      const gen = ++loadGeneration;
      if (nextMultiSeeds && nextMultiSeeds.length === 5) {
        nextMultiSeeds.forEach((s, idx) => {
          loadSingleSeedIntoTex(s, targetLang, gen, (l) => ensureLangTexSet(l).multiFront[idx]);
        });
      } else {
        loadSingleSeedIntoTex(seed, targetLang, gen, (l) => ensureLangTexSet(l).cardFront);
      }
    };

    loadCardTextures(cardSeedRef.current, langRef.current, multiSeedsRef.current);

    const vboPos = gl.createBuffer()!;
    const vboNorm = gl.createBuffer()!;
    const vboUv = gl.createBuffer()!;
    const ibo = gl.createBuffer()!;

    const drawMesh = (
      mesh: { pos: Float32Array; norm: Float32Array; uv: Float32Array; idx: Uint16Array },
      tex: WebGLTexture,
      opts: {
        metallic: number;
        holo: number;
        isInner?: number;
        hasCrimp?: number;
        alpha?: number;
        clipMinY?: number;
        whiteGlow?: number;
        isCardFace?: number;
      },
      modelMat: Float32Array,
      vpMat: Float32Array
    ) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, vboPos);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.pos, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(locPos);
      gl.vertexAttribPointer(locPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, vboNorm);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.norm, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(locNorm);
      gl.vertexAttribPointer(locNorm, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, vboUv);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.uv, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(locUv);
      gl.vertexAttribPointer(locUv, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.DYNAMIC_DRAW);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(uTex, 0);
      gl.uniform1f(uMetallic, opts.metallic);
      gl.uniform1f(uHolo, opts.holo);
      gl.uniform1f(uIsInner, opts.isInner ?? 0.0);
      gl.uniform1f(uHasCrimp, opts.hasCrimp ?? 0.0);
      gl.uniform1f(uAlpha, opts.alpha ?? 1.0);
      gl.uniform1f(uClipMinY, opts.clipMinY ?? -99.0);
      gl.uniform1f(uWhiteGlow, opts.whiteGlow ?? 0.0);
      gl.uniform1f(uIsCardFace, opts.isCardFace ?? 0.0);
      gl.uniformMatrix4fv(uModel, false, modelMat);
      gl.uniformMatrix4fv(uMVP, false, mat4Mul(vpMat, modelMat));
      gl.drawElements(gl.TRIANGLES, mesh.idx.length, gl.UNSIGNED_SHORT, 0);
    };

    const inspectMode = mode === "inspect";
    let rotY = inspectMode ? 0.0 : -0.22;
    let rotX = inspectMode ? 0.0 : 0.08;
    let targetRotY = rotY;
    let targetRotX = rotX;
    let zoomScale = 1.0;
    let targetZoomScale = 1.0;
    let tearP = inspectMode ? 1.0 : 0.0;
    let snapped = inspectMode;
    let notifiedUnlock = inspectMode;
    let rarityPulsePlayed = false;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let revealTime = inspectMode ? 2.5 : 0.0;
    let autoTearActive = false;
    let dragMode: "rotate" | "tear" | null = null;
    let seam: { start: { x: number; y: number }; end: { x: number; y: number } } | null = null;
    let singleCardHitBox: { minX: number; maxX: number; minY: number; maxY: number } | null = null;
    let tearDragWidth = 210;
    let lastX = 0;
    let lastY = 0;
    let lastUiPct = -1;
    let lastUiDeg = -1;

    // 5-Card Unified WebGL Reveal State
    interface MultiSlotState {
      flipState: "facedown" | "charging" | "flipped";
      flipAngle: number; // Math.PI = back facing viewer, 0 = front facing viewer
      chargeElapsed: number;
      chargeDur: number;
      flipFlash: number;
      hoverT: number;
      dealSoundPlayed: boolean;
      fromRevealAll: boolean;
    }
    const makeFreshMultiSlots = (): MultiSlotState[] =>
      Array.from({ length: 5 }, () => ({
        flipState: "facedown",
        flipAngle: Math.PI,
        chargeElapsed: 0,
        chargeDur: 0,
        flipFlash: 0,
        hoverT: 0,
        dealSoundPlayed: false,
        fromRevealAll: false,
      }));
    let multiSlots: MultiSlotState[] = makeFreshMultiSlots();
    const multiHitBoxes: { minX: number; maxX: number; minY: number; maxY: number; cx: number; cy: number }[] =
      Array.from({ length: 5 }, () => ({ minX: 0, maxX: 0, minY: 0, maxY: 0, cx: 0.5, cy: 0.5 }));
    let hoveredSlot = -1;
    let downSlot = -1;
    let downClientX = 0;
    let downClientY = 0;
    let multiStageNotified = false;
    let multiAllNotified = false;
    let multiRevealTimers: number[] = [];
    let pointerNx = 0.5;
    let pointerNy = 0.5;

    const clearMultiTimers = () => {
      for (const id of multiRevealTimers) window.clearTimeout(id);
      multiRevealTimers = [];
    };

    const resetMultiState = () => {
      clearMultiTimers();
      multiSlots = makeFreshMultiSlots();
      hoveredSlot = -1;
      downSlot = -1;
      multiStageNotified = false;
      multiAllNotified = false;
      for (let i = 0; i < 5; i++) {
        const b = newBadgeRefs.current[i];
        if (b) b.style.opacity = "0";
      }
      setMultiReady(false);
      setMultiFlippedCount(0);
    };

    setTearPct(inspectMode ? 100 : 0);
    setUnlocked(inspectMode);
    if (flashRef.current) flashRef.current.style.opacity = "0";
    if (raysRef.current) {
      raysRef.current.style.opacity = inspectMode ? "0.78" : "0";
      raysRef.current.style.transform = inspectMode ? "scale(1.02)" : "scale(0.45)";
    }

    const spawnSparksAt = (nx = 0.5, ny = 0.34, rarity?: CardSeed["rarity"]) => {
      const container = sparksRef.current;
      if (!container) return;
      const colors =
        rarity === "NAUGHTY"
          ? ["#FF4D6D", "#FFB703", "#2CE8A2", "#38BDF8", "#A855F7", "#FFFFFF"]
          : rarity === "UR"
            ? ["#FFFFFF", "#FFF7BE", "#F5C542", "#E5A114"]
            : rarity === "SSR"
              ? ["#FFFFFF", "#FFE3D8", "#F4A28C", "#FF7AA2"]
              : rarity === "SR"
                ? ["#FFFFFF", "#E0F2FE", "#7DD3FC", "#CBD5E1"]
                : ["#FFFFFF", "#FFF7D6", "#F2C14E", "#E8B080"];
      const count = rarity === "NAUGHTY" || rarity === "UR" ? 28 : 18;
      for (let i = 0; i < count; i++) {
        const s = document.createElement("span");
        s.className = "animate-spark absolute w-1.5 h-1.5 shadow-[0_0_8px_rgba(255,255,255,0.9)]";
        s.style.left = `${(nx * 100).toFixed(1)}%`;
        s.style.top = `${(ny * 100).toFixed(1)}%`;
        s.style.background = colors[i % colors.length];
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const dist = (rarity === "NAUGHTY" || rarity === "UR" ? 85 : 55) + Math.random() * 120;
        s.style.setProperty("--dx", `${(Math.cos(ang) * dist).toFixed(0)}px`);
        s.style.setProperty("--dy", `${(Math.sin(ang) * dist).toFixed(0)}px`);
        container.appendChild(s);
        setTimeout(() => s.remove(), 900);
      }
    };

    const spawnSparks = () => spawnSparksAt(0.5, 0.34, dexCardRef.current.rarity);

    const finalizeMultiSlotFlip = (slotIdx: number) => {
      const seeds = multiSeedsRef.current;
      if (!seeds || !seeds[slotIdx]) return;
      const slot = multiSlots[slotIdx];
      if (!slot || slot.flipState === "flipped") return;
      const seed = seeds[slotIdx];
      slot.flipState = "flipped";
      slot.flipFlash = 1.0;
      playCardFlipReveal(seed.rarity);
      const hb = multiHitBoxes[slotIdx];
      spawnSparksAt(hb?.cx ?? 0.5, hb?.cy ?? 0.5, seed.rarity);
      onMultiCardFlipRef.current?.(slotIdx, seed, slot.fromRevealAll);

      const flippedNow = multiSlots.filter((s) => s.flipState === "flipped").length;
      setMultiFlippedCount(flippedNow);
      if (flippedNow === 5 && !multiAllNotified) {
        multiAllNotified = true;
        onMultiAllFlippedRef.current?.();
      }
    };

    const triggerMultiSlotFlip = (slotIdx: number, fromRevealAll = false) => {
      const seeds = multiSeedsRef.current;
      if (!seeds || !seeds[slotIdx]) return;
      const slot = multiSlots[slotIdx];
      if (!slot || slot.flipState !== "facedown") return;
      slot.fromRevealAll = fromRevealAll;
      const rarity = seeds[slotIdx].rarity;
      if (rarity === "UR" || rarity === "NAUGHTY") {
        slot.flipState = "charging";
        slot.chargeElapsed = 0;
        slot.chargeDur = rarity === "NAUGHTY" ? 0.27 : 0.19;
        playRarityChargeCue(rarity === "NAUGHTY");
      } else {
        finalizeMultiSlotFlip(slotIdx);
      }
    };

    const hitTestMultiSlot = (nx: number, ny: number): number => {
      for (let i = 4; i >= 0; i--) {
        const b = multiHitBoxes[i];
        if (nx >= b.minX && nx <= b.maxX && ny >= b.minY && ny <= b.maxY) {
          return i;
        }
      }
      return -1;
    };

    const triggerSnap = () => {
      if (snapped) return;
      snapped = true;
      tearP = 1.0;
      revealTime = 0.0;
      dragMode = null;
      targetRotY = 0.0;
      targetRotX = 0.04;
      setTearPct(100);
      if (showTearGuideRef.current) {
        showTearGuideRef.current = false;
        setShowTearGuide(false);
      }
      markTearGuideSeen();
      spawnSparks();
      playSnapUnlockFanfare(isHighRarityRef.current);
    };

    const isNearSeam = ({ clientX, clientY, pointerType }: PointerEvent) => {
      if (!seam) return false;
      const r = canvas.getBoundingClientRect();
      const { start, end } = seam;
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const x = clientX - r.left - start.x;
      const y = clientY - r.top - start.y;
      const progress = Math.max(0, Math.min(1, (x * dx + y * dy) / (dx * dx + dy * dy)));
      return Math.hypot(x - progress * dx, y - progress * dy) <= (pointerType === "touch" ? 36 : 24);
    };

    const isInMultiInteractive = () =>
      Boolean(multiSeedsRef.current && multiSeedsRef.current.length === 5 && !inspectMode && snapped && multiStageNotified);

    const isOverSingleCard = (nx: number, ny: number) =>
      Boolean(
        singleCardHitBox &&
          nx >= singleCardHitBox.minX &&
          nx <= singleCardHitBox.maxX &&
          ny >= singleCardHitBox.minY &&
          ny <= singleCardHitBox.maxY
      );

    const onDown = (e: PointerEvent) => {
      autoTearActive = false;
      canvas.setPointerCapture(e.pointerId);
      lastX = e.clientX;
      lastY = e.clientY;
      downClientX = e.clientX;
      downClientY = e.clientY;
      if (isInMultiInteractive()) {
        const r = canvas.getBoundingClientRect();
        const nx = (e.clientX - r.left) / Math.max(1, r.width);
        const ny = (e.clientY - r.top) / Math.max(1, r.height);
        downSlot = hitTestMultiSlot(nx, ny);
        dragMode = null;
        return;
      }
      downSlot = -1;
      dragMode = !snapped && isNearSeam(e) ? "tear" : "rotate";
      if (dragMode === "tear" && seam) {
        tearDragWidth = Math.max(100, Math.abs(seam.end.x - seam.start.x) / (1 - tearP));
      }
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointerNx = (e.clientX - r.left) / Math.max(1, r.width);
      pointerNy = (e.clientY - r.top) / Math.max(1, r.height);

      if (isInMultiInteractive()) {
        hoveredSlot = hitTestMultiSlot(pointerNx, pointerNy);
        canvas.style.cursor = hoveredSlot >= 0 ? "pointer" : "default";
        return;
      }

      if (!dragMode) {
        if (!snapped && isNearSeam(e)) {
          canvas.style.cursor = "ew-resize";
        } else if (!inspectMode && snapped && notifiedUnlock && onCardInspectRef.current && isOverSingleCard(pointerNx, pointerNy)) {
          canvas.style.cursor = "zoom-in";
        } else {
          canvas.style.cursor = "grab";
        }
        return;
      }
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      if (dragMode === "rotate") {
        targetRotY += dx * 0.011;
        targetRotX = Math.max(-0.85, Math.min(0.85, targetRotX + dy * 0.008));
      } else if (dragMode === "tear" && !snapped) {
        const facingFront = Math.cos(rotY) >= 0 ? 1 : -1;
        const deltaP = (dx * facingFront) / tearDragWidth;
        if (deltaP > 0) {
          tearP = Math.min(1, tearP + deltaP);
          targetRotY += deltaP * 0.14 * facingFront;
          playTearTick(tearP, Math.min(1.5, deltaP * 28), dexCardRef.current.rarity);
          if (tearP >= SNAP_THRESHOLD) triggerSnap();
        }
      }
    };

    const onUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downClientX, e.clientY - downClientY);
      if (e.type === "pointerup" && isInMultiInteractive() && downSlot >= 0) {
        if (dist < 14) {
          const seeds = multiSeedsRef.current;
          const slot = multiSlots[downSlot];
          if (seeds && seeds[downSlot] && slot) {
            if (slot.flipState === "facedown") {
              triggerMultiSlotFlip(downSlot);
            } else if (slot.flipState === "flipped") {
              onMultiCardInspectRef.current?.(seeds[downSlot]);
            }
          }
        }
      } else if (
        e.type === "pointerup" &&
        !isInMultiInteractive() &&
        !inspectMode &&
        snapped &&
        notifiedUnlock &&
        onCardInspectRef.current &&
        dist < 8
      ) {
        const r = canvas.getBoundingClientRect();
        const nx = (e.clientX - r.left) / Math.max(1, r.width);
        const ny = (e.clientY - r.top) / Math.max(1, r.height);
        if (isOverSingleCard(nx, ny)) {
          onCardInspectRef.current();
        }
      }
      downSlot = -1;
      dragMode = null;
    };

    const onWheel = (e: WheelEvent) => {
      if (!inspectMode) return;
      e.preventDefault();
      targetZoomScale = Math.max(0.92, Math.min(1.18, targetZoomScale - e.deltaY * 0.0009));
      setZoomed(targetZoomScale > 1.08);
    };

    const onLeave = () => {
      hoveredSlot = -1;
      canvas.style.cursor = "default";
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    controllerRef.current = {
      spinToBack: () => {
        const norm = ((targetRotY % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const restY = inspectMode ? 0.0 : -0.18;
        targetRotY = norm > Math.PI * 0.5 && norm < Math.PI * 1.5 ? restY : Math.PI + restY;
        targetRotX = inspectMode ? 0.0 : 0.05;
      },
      toggleZoom: () => {
        const nextZoomed = targetZoomScale <= 1.08;
        targetZoomScale = nextZoomed ? 1.16 : 1.0;
        if (nextZoomed) {
          targetRotY = Math.round(targetRotY / Math.PI) * Math.PI;
          targetRotX = 0.0;
        }
        setZoomed(nextZoomed);
      },
      autoTear: () => {
        if (snapped || inspectMode) return;
        targetRotY = -0.14;
        targetRotX = 0.08;
        autoTearActive = true;
      },
      revealAllMulti: () => {
        if (!isInMultiInteractive()) return;
        const seeds = multiSeedsRef.current;
        if (!seeds || seeds.length !== 5) return;
        let delayMs = 0;
        for (let i = 0; i < 5; i++) {
          if (multiSlots[i].flipState !== "facedown") continue;
          const idx = i;
          const r = seeds[idx].rarity;
          const id = window.setTimeout(() => {
            if (!disposed) triggerMultiSlotFlip(idx, true);
          }, delayMs);
          multiRevealTimers.push(id);
          const fast = autoPlayFastRef.current;
          delayMs += fast
            ? r === "NAUGHTY"
              ? 180
              : r === "UR"
                ? 150
                : 85
            : r === "NAUGHTY"
              ? 300
              : r === "UR"
                ? 240
                : 120;
        }
      },
      reset: () => {
        if (inspectMode) return;
        autoTearActive = false;
        tearP = 0;
        snapped = false;
        notifiedUnlock = false;
        rarityPulsePlayed = false;
        revealTime = 0;
        rotY = -0.22;
        rotX = 0.08;
        targetRotY = -0.22;
        targetRotX = 0.08;
        zoomScale = 1.0;
        targetZoomScale = 1.0;
        resetMultiState();
        setZoomed(false);
        setTearPct(0);
        setUnlocked(false);
        if (flashRef.current) flashRef.current.style.opacity = "0";
        if (raysRef.current) {
          raysRef.current.style.opacity = "0";
          raysRef.current.style.transform = "scale(0.45)";
        }
      },
      setPackSkin: (skinId: PackSkinId) => {
        packSkinRef.current = skinId;
        for (const targetLang of ["zh", "en"] as const) {
          const textures = texSets[targetLang];
          if (textures && textures.skinId !== skinId) {
            applySkinToTexSet(targetLang, textures, skinId);
          }
        }
      },
      syncCard: (nextSeed: CardSeed, nextLang: Lang, resetPack: boolean, nextMultiSeeds?: CardSeed[]) => {
        loadCardTextures(nextSeed, nextLang, nextMultiSeeds);
        if (resetPack && !inspectMode) {
          autoTearActive = false;
          tearP = 0;
          snapped = false;
          notifiedUnlock = false;
          rarityPulsePlayed = false;
          revealTime = 0;
          rotY = -0.22;
          rotX = 0.08;
          targetRotY = -0.22;
          targetRotX = 0.08;
          zoomScale = 1.0;
          targetZoomScale = 1.0;
          resetMultiState();
          setZoomed(false);
          setTearPct(0);
          setUnlocked(false);
          if (flashRef.current) flashRef.current.style.opacity = "0";
          if (raysRef.current) {
            raysRef.current.style.opacity = "0";
            raysRef.current.style.transform = "scale(0.45)";
          }
        }
      },
    };

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    let rafId = 0;
    let prevTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      rotY += (targetRotY - rotY) * 0.14;
      rotX += (targetRotX - rotX) * 0.14;
      zoomScale += (targetZoomScale - zoomScale) * 0.14;

      if (autoTearActive && !snapped) {
        const step = dt * (autoPlayFastRef.current ? 2.2 : 1.15);
        tearP = Math.min(1, tearP + step);
        playTearTick(tearP, 0.9, dexCardRef.current.rarity);
        if (tearP >= SNAP_THRESHOLD) {
          autoTearActive = false;
          triggerSnap();
        }
      }

      const activeMultiSeeds = multiSeedsRef.current;
      const inMulti = Boolean(activeMultiSeeds && activeMultiSeeds.length === 5 && !inspectMode);

      let snapFly = 0.0;
      let packOffsetY = 0.0;
      let packAlpha = 1.0;
      let cardCenterY = 0.02;
      let cardScale = 0.8;
      let cardZPop = 0.0;
      let cardClipMinY = TEAR_Y - 0.12;
      let cardWhiteGlow = 0.0;
      let extraCardSpin = 0.0;
      let multiDissolveT = 0.0;

      if (inspectMode) {
        packAlpha = 0.0;
        cardCenterY = 0.0;
        cardScale = transparentStage ? 1.15 : 1.08;
        cardZPop = 0.32;
        cardClipMinY = -99.0;
      } else if (!snapped) {
        const peekLift = Math.max(0, tearP - 0.22) * 0.26;
        cardCenterY = 0.02 + peekLift;
        cardScale = 0.8;
        cardClipMinY = TEAR_Y - 0.12;
      } else if (inMulti) {
        // Continuous 5-Card WebGL Emergence: pack lowers -> 5 real 3D cards slowly glide out of pack mouth -> fan into 5 slots -> pack dissolves!
        revealTime += dt * (autoPlayFastRef.current ? 1.38 : 1.0);
        targetRotY = 0.0;
        targetRotX = 0.02;

        const flashOp =
          revealTime < 0.06
            ? (revealTime / 0.06) * 0.86
            : Math.max(0, 0.86 * Math.pow(1 - Math.min(1, (revealTime - 0.06) / 0.38), 2.1));
        if (flashRef.current) flashRef.current.style.opacity = flashOp.toFixed(3);
        if (raysRef.current) raysRef.current.style.opacity = "0";

        snapFly = easeOutCubic(revealTime / 0.36);
        const packMakeRoom = easeInOutQuad((revealTime - 0.08) / 0.78);
        packOffsetY = -1.16 * packMakeRoom;

        multiDissolveT = easeInOutQuad((revealTime - 1.4) / 0.62);
        packAlpha = 1.0 - multiDissolveT;
        packOffsetY -= multiDissolveT * 0.55;

        if (revealTime > 1.72 && !multiStageNotified) {
          multiStageNotified = true;
          setMultiReady(true);
          setUnlocked(true);
          onMultiStageReadyRef.current?.();
        }
      } else {
        revealTime += dt;
        const flashOp =
          revealTime < 0.06
            ? (revealTime / 0.06) * 0.96
            : Math.max(0, 0.96 * Math.pow(1 - Math.min(1, (revealTime - 0.06) / 0.36), 2.1));
        if (flashRef.current) flashRef.current.style.opacity = flashOp.toFixed(3);

        const rayT = easeOutCubic(revealTime / 0.55);
        if (raysRef.current) {
          raysRef.current.style.opacity = (rayT * 0.92).toFixed(3);
          raysRef.current.style.transform = `scale(${(0.45 + rayT * 0.62).toFixed(3)})`;
        }

        snapFly = easeOutCubic(revealTime / 0.36);
        const extractT = easeOutCubic((revealTime - 0.12) / 1.13);
        const packMakeRoom = easeInOutQuad((revealTime - 0.08) / 0.72);
        packOffsetY = -1.16 * packMakeRoom;

        const startWorldY = packOffsetY + 0.12;
        const clearWorldY = packOffsetY + TEAR_Y + 0.9;
        const heroCenterY = 0.02;

        const dissolveT = easeInOutQuad((revealTime - 1.25) / 0.47);
        packAlpha = 1.0 - dissolveT;
        packOffsetY -= dissolveT * 0.5;

        const settleT = easeInOutQuad((revealTime - 1.25) / 0.52);
        const risingY = startWorldY + (clearWorldY - startWorldY) * extractT;
        cardCenterY = risingY + (heroCenterY - risingY) * settleT;

        cardScale = 0.8 + extractT * 0.14 + settleT * 0.12;
        cardZPop = extractT * 0.22 + settleT * 0.22;
        extraCardSpin = Math.sin(extractT * Math.PI) * 0.28;
        cardWhiteGlow = Math.max(0, 0.75 * (1 - easeOutCubic(revealTime / 0.65)));
        cardClipMinY = dissolveT > 0.02 ? -99.0 : packOffsetY + TEAR_Y - 0.06;

        if (revealTime > 1.38 && !notifiedUnlock) {
          notifiedUnlock = true;
          setUnlocked(true);
          onUnlockedRef.current?.();
        }
      }

      const floatY = Math.sin(now * 0.0018) * 0.028;
      const aspect = canvas.width / Math.max(1, canvas.height);
      const proj = mat4Perspective((36 * Math.PI) / 180, aspect, 0.1, 30.0);
      const tanHalfFov = Math.tan((18 * Math.PI) / 180);

      let camZ: number;
      if (inMulti && snapped) {
        const isWide = aspect >= 1.22;
        const targetMultiCamZ = isWide
          ? Math.max(1.18 / tanHalfFov, 3.38 / (aspect * tanHalfFov))
          : Math.max(1.42 / tanHalfFov, 1.54 / (Math.max(0.55, aspect) * tanHalfFov));
        const pullT = easeInOutQuad((revealTime - 0.5) / 1.05);
        camZ = 4.95 + (targetMultiCamZ - 4.95) * pullT;
      } else {
        const dollyBump = !inspectMode && snapped ? Math.sin(Math.min(1, revealTime / 1.75) * Math.PI) * 0.58 : 0.0;
        const portraitPackCamZ = aspect < 0.95 ? 5.65 : 4.95;
        const baseCamZ = inspectMode ? (transparentStage ? 3.55 : 3.88) / zoomScale : portraitPackCamZ;
        camZ = baseCamZ + dollyBump;
      }

      const view = mat4Translate(
        0,
        inspectMode
          ? floatY * (zoomScale > 1.08 ? 0.15 : 0.6)
          : inMulti && snapped
            ? 0.02
            : (aspect < 0.95 ? -0.02 : -0.05) + floatY,
        -camZ
      );
      const vp = mat4Mul(proj, view);
      gl.uniform3f(uCamPos, 0, 0, camZ);

      const tSet = ensureLangTexSet(langRef.current);
      const curDexCard = dexCardRef.current;
      const isRareTeasePack =
        curDexCard.rarity === "SSR" || curDexCard.rarity === "UR" || curDexCard.rarity === "NAUGHTY";
      const rareTease =
        !inspectMode && !snapped && isRareTeasePack && tearP > 0.34
          ? easeInOutQuad((tearP - 0.34) / (SNAP_THRESHOLD - 0.34))
          : 0;
      if (rareTease > 0 && tearP >= 0.4 && !rarityPulsePlayed) {
        rarityPulsePlayed = true;
        playSeamRarityPulse(curDexCard.rarity as "SSR" | "UR" | "NAUGHTY");
      }
      const teaseShakeAmp =
        rareTease > 0.12 && !reducedMotion
          ? (curDexCard.rarity === "NAUGHTY" ? 0.022 : curDexCard.rarity === "UR" ? 0.017 : 0.011) * rareTease
          : 0;
      const teaseRotY = teaseShakeAmp > 0 ? Math.sin(now * 0.068) * teaseShakeAmp : 0;
      const teaseRotX = teaseShakeAmp > 0 ? Math.cos(now * 0.056) * teaseShakeAmp * 0.65 : 0;
      const rotMat = mat4Mul(mat4RotX(rotX + teaseRotX), mat4RotY(rotY + teaseRotY));

      const seamGuide = seamGuideRef.current;
      const seamGlow = seamGlowRef.current;
      if (!inspectMode && !snapped) {
        const packView = mat4Mul(vp, rotMat);
        const side = Math.cos(rotY) >= 0 ? 1 : -1;
        const left = projectToScreen(packView, ...evalPackVertex(tearP, TEAR_V, side, false, tearP, 0));
        const right = projectToScreen(packView, ...evalPackVertex(1, TEAR_V, side, false, tearP, 0));
        const start = { x: left.nx * cw, y: left.ny * ch };
        const end = { x: right.nx * cw, y: right.ny * ch };
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        seam = Math.abs(dx) >= 16 ? { start, end } : null;
        if (seamGuide && seam && showTearGuideRef.current) {
          seamGuide.style.transform = `translate3d(${start.x}px, ${start.y}px, 0)`;
          seamGuide.style.setProperty("--seam-length", `${Math.hypot(dx, dy)}px`);
          seamGuide.style.setProperty("--seam-angle", `${Math.atan2(dy, dx)}rad`);
          seamGuide.toggleAttribute("data-reversed", dx < 0);
        }
        if (seamGlow) {
          if (rareTease > 0.02) {
            const gStart = projectToScreen(packView, ...evalPackVertex(0, TEAR_V, side, false, tearP, 0));
            const gEnd = projectToScreen(packView, ...evalPackVertex(tearP, TEAR_V, side, false, tearP, 0));
            const gx0 = gStart.nx * cw;
            const gy0 = gStart.ny * ch;
            const gx1 = gEnd.nx * cw;
            const gy1 = gEnd.ny * ch;
            const gdx = gx1 - gx0;
            const gdy = gy1 - gy0;
            const gLen = Math.hypot(gdx, gdy);
            if (gLen >= 10) {
              seamGlow.hidden = false;
              seamGlow.dataset.rarity = curDexCard.rarity;
              seamGlow.style.transform = `translate3d(${gx0}px, ${gy0}px, 0) rotate(${Math.atan2(gdy, gdx)}rad)`;
              seamGlow.style.setProperty("--glow-length", `${gLen}px`);
              seamGlow.style.setProperty("--glow-power", (0.28 + rareTease * 0.72).toFixed(3));
            } else {
              seamGlow.hidden = true;
            }
          } else {
            seamGlow.hidden = true;
          }
        }
        if (raysRef.current) {
          if (rareTease > 0.05) {
            const maxPreRay = curDexCard.rarity === "NAUGHTY" ? 0.44 : curDexCard.rarity === "UR" ? 0.36 : 0.24;
            raysRef.current.style.opacity = (rareTease * maxPreRay).toFixed(3);
            raysRef.current.style.transform = `scale(${(0.45 + rareTease * 0.24).toFixed(3)})`;
          } else {
            raysRef.current.style.opacity = "0";
          }
        }
      } else {
        seam = null;
        if (seamGlow) seamGlow.hidden = true;
      }
      if (seamGuide) seamGuide.hidden = !seam || !showTearGuideRef.current;

      if (inMulti && activeMultiSeeds) {
        singleCardHitBox = null;
        if (snapped || tearP > 0.22) {
          gl.cullFace(gl.BACK);
          const isWide = aspect >= 1.22;
          const targetScale = isWide ? 0.92 : 0.68;
          const cardFrontGeo = buildCardFace(0, 1.0, true);
          const cardBackGeo = buildCardFace(0, 1.0, false);

          for (let i = 0; i < 5; i++) {
            const seed = activeMultiSeeds[i];
            const slot = multiSlots[i];

            // Compute target layout slot (big crisp 1x5 row on desktop, 3+2 pyramid on narrow mobile)
            const slotX = isWide
              ? (i - 2) * 1.25
              : i < 3
                ? (i - 1) * 0.96
                : (i - 3.5) * 0.98;
            const slotY = isWide ? 0.03 : i < 3 ? 0.68 : -0.68;

            let cx = 0;
            let cy = 0.02;
            let cz = (2 - i) * 0.024;
            let sc = 0.78;
            let clipY = -99.0;
            let flipY = Math.PI;
            let tiltX = 0;
            let tiltY = 0;
            let glow = 0;

            if (!snapped) {
              const peekLift = Math.max(0, tearP - 0.22) * 0.24;
              cy = packOffsetY + 0.02 + peekLift - i * 0.008;
              cx = 0;
              cz = (2 - i) * 0.022;
              sc = 0.78;
              // Convert world-space pouch tear lip Y into card-local Y so cards NEVER slice in mid-air!
              clipY = (packOffsetY + TEAR_Y - 0.06 - cy) / sc;
            } else {
              // Neat unified deck emergence (zero inter-card clipping) followed by clean horizontal fan-out
              const emergeDelay = 0.08 + i * 0.025;
              const emergeT = easeOutCubic((revealTime - emergeDelay) / 0.76);
              if (emergeT > 0.16 && !slot.dealSoundPlayed) {
                slot.dealSoundPlayed = true;
                playCardDealWhoosh(i);
              }
              const fanT = easeInOutQuad((revealTime - (0.64 + i * 0.055)) / 0.86);

              const startY = packOffsetY + 0.08;
              const clearY = packOffsetY + TEAR_Y + 0.88;
              const risenY = startY + (clearY - startY) * emergeT;
              const idleBob = Math.sin(now * 0.0022 + i * 1.15) * 0.026 * fanT;

              // Update charging / flipped transitions
              if (slot.flipState === "charging") {
                slot.chargeElapsed += dt;
                if (slot.chargeElapsed >= slot.chargeDur) {
                  finalizeMultiSlotFlip(i);
                }
              }
              if (slot.flipState === "flipped") {
                slot.flipAngle += (0 - slot.flipAngle) * Math.min(1, dt * 11);
                slot.flipFlash = Math.max(0, slot.flipFlash - dt * 2.1);
              }

              const targetHover = multiStageNotified && hoveredSlot === i ? 1 : 0;
              slot.hoverT += (targetHover - slot.hoverT) * Math.min(1, dt * 14);

              // Keep strict monotonic Z separation (0.030 = 3.75x card thickness) until cards clear each other in X (fanT > 0.72)!
              // Hover stays cleanly in-slot (gentle lift + subtle 1.025x scale + tiny Z) so it NEVER clips edges or overlaps neighbors.
              const zFlatten = easeInOutQuad((fanT - 0.72) / 0.28);
              cx = slotX * fanT;
              cy = risenY + (slotY - risenY) * fanT + idleBob + slot.hoverT * 0.055;
              cz = (2 - i) * 0.03 * (1 - zFlatten) + slot.hoverT * 0.025 + (slot.flipState === "flipped" ? 0.03 : 0);
              sc = (0.78 + (targetScale - 0.78) * fanT) * (1 + slot.hoverT * 0.025);
              // World-to-local pouch mouth clip plane (only while cards are still rising out of the red foil mouth)
              clipY =
                multiDissolveT > 0.02 || fanT > 0.28
                  ? -99.0
                  : (packOffsetY + TEAR_Y - 0.04 - cy) / Math.max(0.1, sc);
              flipY = slot.flipAngle;

              if (slot.flipState === "charging") {
                const shakeAmp = seed.rarity === "NAUGHTY" ? 0.065 : 0.045;
                cx += Math.sin(now * 0.085 + i) * shakeAmp;
                cy += Math.cos(now * 0.095 + i) * shakeAmp * 0.7;
                sc *= 1.07;
                cz += 0.28;
                glow = 0.28 + 0.48 * Math.min(1, slot.chargeElapsed / Math.max(0.05, slot.chargeDur));
              } else if (slot.flipState === "flipped") {
                glow = slot.flipFlash * (seed.rarity === "NAUGHTY" || seed.rarity === "UR" ? 0.85 : 0.45);
              } else if (multiStageNotified) {
                // Subtle card-back tier tease pulse (N calm -> SR cool -> SSR warm -> UR bright gold -> NAUGHTY vibrant pulse)
                const pulse = 0.5 + 0.5 * Math.sin(now * (seed.rarity === "NAUGHTY" ? 0.009 : 0.0055) + i);
                if (seed.rarity === "NAUGHTY") glow = 0.18 + pulse * 0.2;
                else if (seed.rarity === "UR") glow = 0.14 + pulse * 0.14;
                else if (seed.rarity === "SSR") glow = 0.08 + pulse * 0.08;
                else if (seed.rarity === "SR") glow = 0.03 + pulse * 0.04;
              }

              if (slot.hoverT > 0.01) {
                const hb = multiHitBoxes[i];
                const relX = (pointerNx - hb.cx) / Math.max(0.04, (hb.maxX - hb.minX) * 0.5);
                const relY = (pointerNy - hb.cy) / Math.max(0.04, (hb.maxY - hb.minY) * 0.5);
                tiltY = Math.max(-0.14, Math.min(0.14, relX * 0.13)) * slot.hoverT;
                tiltX = Math.max(-0.1, Math.min(0.1, relY * 0.09)) * slot.hoverT;
                glow = Math.min(1, glow + slot.hoverT * 0.05);
              }
            }

            // Build per-card model matrix: translate(cx, cy, cz) * rotX * rotY * scale
            const sMat = new Float32Array([
              sc, 0, 0, 0,
              0, sc, 0, 0,
              0, 0, sc, 0,
              0, 0, 0, 1,
            ]);
            const localRot = snapped
              ? mat4Mul(mat4RotX(rotX * 0.25 + tiltX), mat4RotY(flipY + tiltY))
              : mat4Mul(rotMat, mat4RotY(Math.PI));
            const cardModel = mat4Mul(mat4Translate(cx, cy, cz), mat4Mul(localRot, sMat));

            const r = seed.rarity;
            const holoStrength =
              r === "NAUGHTY" ? 1.42 : r === "UR" ? 1.15 : r === "SSR" ? 0.88 : r === "SR" ? 0.58 : 0.24;
            const cardMetallic =
              r === "NAUGHTY" || r === "UR" ? 0.8 : r === "SSR" ? 0.66 : r === "SR" ? 0.54 : 0.36;

            drawMesh(
              cardFrontGeo,
              tSet.multiFront[i],
              { metallic: cardMetallic, holo: holoStrength, alpha: 1.0, clipMinY: clipY, whiteGlow: glow, isCardFace: 1.0 },
              cardModel,
              vp
            );
            drawMesh(
              cardBackGeo,
              tSet.cardBack,
              {
                metallic: 0.55,
                holo: r === "NAUGHTY" ? 1.25 : r === "UR" ? 0.92 : r === "SSR" ? 0.68 : 0.42,
                alpha: 1.0,
                clipMinY: clipY,
                whiteGlow: glow,
              },
              cardModel,
              vp
            );

            // Project card screen-space hitbox for pixel-exact hover & click (exact quad bounds)
            const hw = 0.62 * sc;
            const hh = 0.87 * sc;
            const pTL = projectToScreen(vp, cx - hw, cy + hh, cz);
            const pBR = projectToScreen(vp, cx + hw, cy - hh, cz);
            const pC = projectToScreen(vp, cx, cy, cz);
            multiHitBoxes[i] = {
              minX: Math.min(pTL.nx, pBR.nx),
              maxX: Math.max(pTL.nx, pBR.nx),
              minY: Math.min(pTL.ny, pBR.ny),
              maxY: Math.max(pTL.ny, pBR.ny),
              cx: pC.nx,
              cy: pC.ny,
            };

            const badgeEl = newBadgeRefs.current[i];
            if (badgeEl) {
              const isNew = Boolean(multiNewSlotsRef.current?.[i]);
              const showBadge = multiStageNotified && isNew && slot.flipState === "flipped" && slot.flipAngle < 0.72;
              if (showBadge) {
                const hb = multiHitBoxes[i];
                badgeEl.style.opacity = "1";
                badgeEl.style.left = `${(hb.maxX * 100).toFixed(2)}%`;
                badgeEl.style.top = `${(hb.minY * 100).toFixed(2)}%`;
              } else {
                badgeEl.style.opacity = "0";
              }
            }
          }
        } else {
          for (let i = 0; i < 5; i++) {
            const badgeEl = newBadgeRefs.current[i];
            if (badgeEl) badgeEl.style.opacity = "0";
          }
        }
      } else if (inspectMode || tearP > 0.22 || snapped) {
        gl.cullFace(gl.BACK);
        const cardRot = snapped ? mat4Mul(mat4RotX(rotX), mat4RotY(rotY + extraCardSpin)) : rotMat;
        const cardFront = buildCardFace(cardCenterY, cardScale, true);
        const cardBack = buildCardFace(cardCenterY, cardScale, false);
        const cardModel = snapped
          ? mat4Mul(mat4Translate(0, 0, cardZPop), cardRot)
          : mat4Mul(mat4Translate(0, packOffsetY, 0), rotMat);

        const holoStrength =
          curDexCard.rarity === "NAUGHTY"
            ? 1.38
            : curDexCard.rarity === "UR"
              ? 1.12
              : curDexCard.rarity === "SSR"
                ? 0.85
                : curDexCard.rarity === "SR"
                  ? 0.56
                  : 0.25;
        const cardMetallic =
          curDexCard.rarity === "NAUGHTY" || curDexCard.rarity === "UR"
            ? 0.78
            : curDexCard.rarity === "SSR"
              ? 0.65
              : curDexCard.rarity === "SR"
                ? 0.52
                : 0.36;
        drawMesh(cardFront, tSet.cardFront, { metallic: cardMetallic, holo: holoStrength, alpha: 1.0, clipMinY: cardClipMinY, whiteGlow: cardWhiteGlow, isCardFace: 1.0 }, cardModel, vp);
        drawMesh(cardBack, tSet.cardBack, { metallic: 0.55, holo: 0.45, alpha: 1.0, clipMinY: cardClipMinY, whiteGlow: cardWhiteGlow }, cardModel, vp);

        if (!inspectMode && snapped && notifiedUnlock) {
          const hw = 0.62 * cardScale;
          const hh = 0.87 * cardScale;
          const cardMvp = mat4Mul(vp, cardModel);
          const corners = [
            projectToScreen(cardMvp, -hw, cardCenterY + hh, 0),
            projectToScreen(cardMvp, hw, cardCenterY + hh, 0),
            projectToScreen(cardMvp, -hw, cardCenterY - hh, 0),
            projectToScreen(cardMvp, hw, cardCenterY - hh, 0),
          ];
          singleCardHitBox = {
            minX: Math.min(...corners.map((p) => p.nx)),
            maxX: Math.max(...corners.map((p) => p.nx)),
            minY: Math.min(...corners.map((p) => p.ny)),
            maxY: Math.max(...corners.map((p) => p.ny)),
          };
        } else {
          singleCardHitBox = null;
        }
      } else {
        singleCardHitBox = null;
      }

      if (packAlpha > 0.01) {
        const packModel = mat4Mul(mat4Translate(0, packOffsetY, 0), rotMat);
        const botFront = buildGridMesh(TEAR_V, 1.0, ROWS_BOT, 1, false, tearP, 0);
        const botBack = buildGridMesh(TEAR_V, 1.0, ROWS_BOT, -1, false, tearP, 0);

        gl.cullFace(gl.FRONT);
        drawMesh(botFront, tSet.front, { metallic: 0.92, holo: 0.12, isInner: 1.0, alpha: packAlpha }, packModel, vp);
        drawMesh(botBack, tSet.back, { metallic: 0.92, holo: 0.12, isInner: 1.0, alpha: packAlpha }, packModel, vp);

        gl.cullFace(gl.BACK);
        drawMesh(botFront, tSet.front, { metallic: 0.72, holo: 0.22, hasCrimp: 1.0, alpha: packAlpha }, packModel, vp);
        drawMesh(botBack, tSet.back, { metallic: 0.68, holo: 0.16, hasCrimp: 1.0, alpha: packAlpha }, packModel, vp);

        if (snapFly < 0.98) {
          const topAlpha = packAlpha * (1.0 - snapFly * 0.9);
          const topFront = buildGridMesh(0.0, TEAR_V, ROWS_TOP, 1, true, tearP, snapFly);
          const topBack = buildGridMesh(0.0, TEAR_V, ROWS_TOP, -1, true, tearP, snapFly);
          gl.cullFace(gl.FRONT);
          drawMesh(topFront, tSet.front, { metallic: 0.95, holo: 0.15, isInner: 1.0, alpha: topAlpha }, packModel, vp);
          drawMesh(topBack, tSet.back, { metallic: 0.95, holo: 0.15, isInner: 1.0, alpha: topAlpha }, packModel, vp);
          gl.cullFace(gl.BACK);
          drawMesh(topFront, tSet.front, { metallic: 0.78, holo: 0.24, hasCrimp: 1.0, alpha: topAlpha }, packModel, vp);
          drawMesh(topBack, tSet.back, { metallic: 0.74, holo: 0.18, hasCrimp: 1.0, alpha: topAlpha }, packModel, vp);
        }
      }

      const nextPct = Math.round(tearP * 100);
      if (nextPct !== lastUiPct) {
        lastUiPct = nextPct;
        setTearPct(nextPct);
      }
      const nextDeg = ((Math.round((rotY * 180) / Math.PI) % 360) + 360) % 360;
      if (nextDeg !== lastUiDeg) {
        lastUiDeg = nextDeg;
        setRotDeg(nextDeg);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      clearMultiTimers();
      cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("wheel", onWheel);
      Object.values(texSets).forEach((set) => {
        if (!set) return;
        gl.deleteTexture(set.front);
        gl.deleteTexture(set.back);
        gl.deleteTexture(set.cardBack);
        gl.deleteTexture(set.cardFront);
        set.multiFront.forEach((t) => gl.deleteTexture(t));
      });
      gl.deleteBuffer(vboPos);
      gl.deleteBuffer(vboNorm);
      gl.deleteBuffer(vboUv);
      gl.deleteBuffer(ibo);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      controllerRef.current = null;
    };
  }, [mode, webglUnsupported, transparentStage]);

  // Ultra-fast (<8ms) in-place texture & animation sync when rolling a new pack or toggling EN/ZH — NEVER tears down WebGL!
  useEffect(() => {
    const seedChanged = prevCardSeedRef.current !== cardSeed;
    const multiChanged = prevMultiSeedsRef.current !== multiCardSeeds;
    const langChanged = prevLangRef.current !== lang;
    if (!seedChanged && !multiChanged && !langChanged) return;
    prevCardSeedRef.current = cardSeed;
    prevMultiSeedsRef.current = multiCardSeeds;
    prevLangRef.current = lang;
    controllerRef.current?.syncCard(cardSeed, lang, seedChanged || multiChanged, multiCardSeeds);
  }, [cardSeed, multiCardSeeds, lang]);

  // Hot-swap foil pack skin textures in place without rebuilding WebGL
  useEffect(() => {
    if (packSkin === prevPackSkinRef.current) return;
    prevPackSkinRef.current = packSkin;
    controllerRef.current?.setPackSkin(packSkin);
  }, [packSkin]);

  // Trigger automatic pack tear when parent increments autoTearTrigger
  useEffect(() => {
    if (autoTearTrigger === prevAutoTearRef.current) return;
    prevAutoTearRef.current = autoTearTrigger;
    controllerRef.current?.autoTear();
  }, [autoTearTrigger]);

  // Trigger staggered "Reveal All" when parent increments revealAllTrigger
  useEffect(() => {
    if (revealAllTrigger === prevRevealAllRef.current) return;
    prevRevealAllRef.current = revealAllTrigger;
    controllerRef.current?.revealAllMulti();
  }, [revealAllTrigger]);

  if (webglUnsupported) {
    return (
      <FoilPack2DFallback
        cardSeed={cardSeed}
        lang={lang}
        mode={mode}
        multiCardSeeds={multiCardSeeds}
        multiNewSlots={multiNewSlots}
        autoTearTrigger={autoTearTrigger}
        revealAllTrigger={revealAllTrigger}
        onUnlocked={onUnlocked}
        onCardInspect={onCardInspect}
        onMultiStageReady={onMultiStageReady}
        onMultiCardFlip={onMultiCardFlip}
        onMultiCardInspect={onMultiCardInspect}
        onMultiAllFlipped={onMultiAllFlipped}
        showNewPackButton={showNewPackButton}
        onRequestNewPack={onRequestNewPack}
        unlockBadgeText={unlockBadgeText}
        isNewUnlock={isNewUnlock}
        unlockedAction={unlockedAction}
        packSkin={packSkin}
        transparentStage={transparentStage}
      />
    );
  }

  return (
    <div
      className={
        transparentStage
          ? "relative w-full overflow-visible select-none touch-none"
          : "relative w-full rounded-xl border-2 border-[#1e3a2d] overflow-hidden select-none touch-none"
      }
      style={{
        height,
        background: transparentStage
          ? "transparent"
          : "radial-gradient(ellipse at 50% 44%, rgba(36, 114, 78, 0.2) 0%, rgba(8, 18, 14, 0.74) 76%)",
      }}
    >
      {/* Back Layer: 5-Tier Rarity-Specific Rotating God Rays & Halo */}
      {!transparentStage && (
      <div
        ref={raysRef}
        className="absolute inset-0 flex items-center justify-center pointer-events-none z-[1] opacity-0"
      >
        <div
          className="w-[680px] h-[680px] rounded-full animate-god-rays"
          style={{
            background:
              dexCard.rarity === "NAUGHTY"
                ? "repeating-conic-gradient(from 0deg, rgba(255,77,109,0.52) 0deg 10deg, transparent 10deg 20deg, rgba(255,183,3,0.52) 20deg 30deg, transparent 30deg 40deg, rgba(44,232,162,0.52) 40deg 50deg, transparent 50deg 60deg, rgba(56,189,248,0.52) 60deg 70deg, transparent 70deg 80deg, rgba(168,85,247,0.52) 80deg 90deg, transparent 90deg 100deg)"
                : dexCard.rarity === "UR"
                  ? "repeating-conic-gradient(from 0deg, rgba(245,197,66,0.52) 0deg 12deg, rgba(255,255,255,0) 12deg 28deg)"
                  : dexCard.rarity === "SSR"
                    ? "repeating-conic-gradient(from 0deg, rgba(244,140,165,0.42) 0deg 12deg, rgba(255,255,255,0) 12deg 30deg)"
                    : dexCard.rarity === "SR"
                      ? "repeating-conic-gradient(from 0deg, rgba(148,210,255,0.34) 0deg 10deg, rgba(255,255,255,0) 10deg 32deg)"
                      : "repeating-conic-gradient(from 0deg, rgba(212,147,94,0.24) 0deg 10deg, rgba(255,255,255,0) 10deg 36deg)",
            WebkitMaskImage:
              "radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.8) 38%, rgba(0,0,0,0) 68%)",
            maskImage:
              "radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.8) 38%, rgba(0,0,0,0) 68%)",
          }}
        />
        <div
          className="absolute w-[310px] h-[310px] rounded-full"
          style={{
            background:
              dexCard.rarity === "NAUGHTY"
                ? "radial-gradient(circle, rgba(255,255,255,0.72) 0%, rgba(168,85,247,0.48) 34%, rgba(56,189,248,0.26) 58%, rgba(255,255,255,0) 76%)"
                : dexCard.rarity === "UR"
                  ? "radial-gradient(circle, rgba(255,252,224,0.75) 0%, rgba(245,197,66,0.55) 38%, rgba(255,255,255,0) 74%)"
                  : dexCard.rarity === "SSR"
                    ? "radial-gradient(circle, rgba(255,240,242,0.64) 0%, rgba(244,140,165,0.46) 38%, rgba(255,255,255,0) 74%)"
                    : dexCard.rarity === "SR"
                      ? "radial-gradient(circle, rgba(240,249,255,0.58) 0%, rgba(125,211,252,0.38) 36%, rgba(255,255,255,0) 72%)"
                      : "radial-gradient(circle, rgba(255,245,232,0.46) 0%, rgba(212,147,94,0.3) 36%, rgba(255,255,255,0) 70%)",
          }}
        />
      </div>
      )}

      {/* Middle Layer: WebGL 3D Canvas */}
      <canvas ref={canvasRef} className="relative z-[2] w-full h-full block" />

      {mode === "pack" && !transparentStage && (
        <div ref={seamGlowRef} hidden className="pack-seam-glow pointer-events-none absolute top-0 left-0 z-[3]">
          <span aria-hidden className="pack-seam-glow-bloom" />
          <span aria-hidden className="pack-seam-glow-core" />
        </div>
      )}

      {mode === "pack" && !transparentStage && showTearGuide && (
        <div ref={seamGuideRef} hidden className="pack-seam pointer-events-none absolute top-0 left-0 z-[4]">
          <span aria-hidden className="pack-seam-line" />
          {tearPct === 0 && (
            <span className="pack-seam-tip font-ui-pixel text-xs">
              {lang === "zh" ? "沿虚线拖动撕开" : "Drag along the seam"}
            </span>
          )}
        </div>
      )}

      {/* Front VFX Layers */}
      {!transparentStage && (
        <>
          <div ref={sparksRef} className="absolute inset-0 z-[5] pointer-events-none overflow-hidden" />
          <div
            ref={flashRef}
            className="absolute inset-0 z-[6] pointer-events-none opacity-0"
            style={{
              background:
                "radial-gradient(circle at 50% 34%, rgba(255,255,255,1) 0%, rgba(255,253,240,0.94) 30%, rgba(255,246,210,0.72) 62%, rgba(255,255,255,0.25) 100%)",
            }}
          />
          {isMultiMode && (
            <div className="absolute inset-0 z-[8] pointer-events-none overflow-hidden">
              {[0, 1, 2, 3, 4].map((slotIdx) => (
                <div
                  key={slotIdx}
                  ref={(el) => {
                    newBadgeRefs.current[slotIdx] = el;
                  }}
                  className="absolute w-max whitespace-nowrap opacity-0 transition-opacity duration-200"
                  style={{
                    transform: "translate(-80%, -38%) rotate(6deg)",
                  }}
                >
                  <span className="inline-flex items-center gap-0.5 whitespace-nowrap px-2 py-0.5 font-arcade text-[10px] sm:text-[11px] font-black tracking-[0.08em] text-[#fffdf7] bg-gradient-to-r from-[#e11d48] via-[#f97316] to-[#f5c542] border-2 border-[#070c09] shadow-[2px_2px_0_#070c09,0_0_12px_rgba(245,197,66,0.75)]">
                    ★ NEW
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Top HUD */}
      {!transparentStage && (
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2 pointer-events-none">
        {mode === "pack" ? (
          <span
            className={`font-ui-pixel text-xs px-2 py-1 border bg-[#08120e]/80 ${
              unlocked ? "border-[#3ee07f]/70 text-[#3ee07f]" : "border-[#f2c14e]/50 text-[#f2c14e]"
            }`}
          >
            {isMultiMode && multiReady
              ? lang === "zh"
                ? `五连翻牌 · 已开 ${multiFlippedCount}/5`
                : `5-CARD REVEAL · ${multiFlippedCount}/5`
              : unlocked
                ? lang === "zh"
                  ? "已解锁!"
                  : "UNLOCKED!"
                : `${lang === "zh" ? "已撕 " : "TEAR "}${tearPct}%`}
          </span>
        ) : (
          <span className="font-ui-pixel text-xs px-2 py-1 border border-[#f2c14e]/60 bg-[#08120e]/80 text-[#f2c14e]">
            {dexCard.cardNo}
          </span>
        )}
        {!(isMultiMode && multiReady) && (
          <span className="hidden sm:inline-block font-ui-pixel text-xs px-2 py-1 border border-[#f2c14e]/35 bg-[#08120e]/75 text-[#d7d2c5]">
            {lang === "zh" ? `旋转 ${rotDeg}°` : `ROT ${rotDeg}°`}
          </span>
        )}
      </div>
      )}

      {!transparentStage && (
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
        {mode === "pack" && (
          <button
            type="button"
            onClick={toggleMute}
            title={muted ? "Unmute SFX" : "Mute SFX"}
            className="font-ui-pixel text-xs px-2 py-1.5 border border-[#2c5543] bg-[#10241c]/90 text-[#e7e1d3] hover:border-[#f2c14e] cursor-pointer"
          >
            {muted ? "🔇" : "🔊"}
          </button>
        )}
        {mode === "inspect" && (
          <button
            type="button"
            onClick={() => controllerRef.current?.toggleZoom()}
            className={`font-ui-pixel text-xs px-2.5 py-1.5 border cursor-pointer ${
              zoomed
                ? "border-[#f2c14e] bg-[#2a220c]/95 text-[#ffe599]"
                : "border-[#2c5543] bg-[#10241c]/90 text-[#e7e1d3] hover:border-[#f2c14e]"
            }`}
          >
            {zoomed
              ? lang === "zh"
                ? "🔍 还原"
                : "🔍 RESET"
              : lang === "zh"
                ? "🔍 放大看字"
                : "🔍 ZOOM IN"}
          </button>
        )}
        {!(isMultiMode && multiReady) && (
          <button
            type="button"
            onClick={() => controllerRef.current?.spinToBack()}
            className="font-ui-pixel text-xs px-2.5 py-1.5 border border-[#2c5543] bg-[#10241c]/90 text-[#e7e1d3] hover:border-[#f2c14e] cursor-pointer"
          >
            {lang === "zh" ? "翻看背面 ↻" : "FLIP BACK ↻"}
          </button>
        )}
        {showNewPackButton && (!isMultiMode || multiFlippedCount === 5) && (
          <button
            type="button"
            onClick={() => {
              if (onRequestNewPack) onRequestNewPack();
              else controllerRef.current?.reset();
            }}
            className="font-ui-pixel text-xs px-2.5 py-1.5 border border-[#2c5543] bg-[#10241c]/90 text-[#f2c14e] hover:border-[#f2c14e] cursor-pointer"
          >
            {isMultiMode
              ? lang === "zh"
                ? "再撕五连"
                : "NEW 5×"
              : lang === "zh"
                ? "再撕一包"
                : "NEW PACK"}
          </button>
        )}
      </div>
      )}

      {/* Unlocked Banner: ONLY show single-card celebratory banner outside multi-card mode */}
      {mode === "pack" && !isMultiMode && (
        <div role="status" className="absolute inset-x-3 top-[48px] z-10 pointer-events-none flex flex-col items-center gap-1 text-center">
          {unlocked && isNewUnlock && (
            <div className="px-3 py-1 bg-[#0b1712]/92 border-2 border-[#f2c14e] shadow-[0_6px_20px_rgba(0,0,0,0.55)] font-ui-pixel text-xs text-[#fff5c8]">
              {lang === "zh"
                ? `★ 首次收录 · ${dexCard.nameZh}`
                : `★ FIRST ENTRY · ${dexCard.nameEn}`}
            </div>
          )}
          {unlocked && unlockBadgeText && (
            <div
              className={`px-2.5 py-0.5 font-ui-pixel text-xs border ${
                isNewUnlock
                  ? "bg-[#123d28]/95 border-[#3ee07f] text-[#86efac]"
                  : "bg-[#122019]/90 border-[#f2c14e]/55 text-[#ffe599]"
              }`}
            >
              {unlockBadgeText}
            </div>
          )}
        </div>
      )}

      {/* Bottom Controls */}
      {!transparentStage && !(mode === "inspect" && zoomed) && !(isMultiMode && tearPct === 100 && !multiReady) && (
        <div className="absolute bottom-2.5 sm:bottom-3 left-2.5 sm:left-3 right-2.5 sm:right-3 z-10 flex items-center justify-between gap-2 flex-nowrap pointer-events-none">
          {(!unlocked || mode === "inspect" || (isMultiMode && multiReady) || Boolean(onCardInspect)) && (
            <div
              className={`min-w-0 text-xs text-[#b4d1c2] bg-[#08120e]/82 border border-white/10 px-2 sm:px-2.5 py-1.5 rounded ${
                unlocked && mode === "pack" && !isMultiMode ? "hidden sm:block" : ""
              }`}
            >
              {mode === "inspect" ? (
                lang === "zh" ? (
                  <>
                    <strong className="text-[#f2c14e]">360° 鉴赏：</strong>拖动旋转
                    <span className="hidden sm:inline"> · 滚轮缩放</span>
                  </>
                ) : (
                  <>
                    <strong className="text-[#f2c14e]">360° Inspect:</strong> Drag to tilt
                    <span className="hidden sm:inline"> · Scroll to zoom</span>
                  </>
                )
              ) : isMultiMode && multiReady ? (
                lang === "zh" ? (
                  <>
                    <span className="sm:hidden">点卡背翻牌 · 点正面鉴赏</span>
                    <span className="hidden sm:inline">
                      <strong className="text-[#f2c14e]">五连翻牌：</strong>逐张点击卡背翻开 · 点击已翻卡 360° 鉴赏
                    </span>
                  </>
                ) : (
                  <>
                    <span className="sm:hidden">Tap backs to flip · Tap fronts to inspect</span>
                    <span className="hidden sm:inline">
                      <strong className="text-[#f2c14e]">5-Card Stage:</strong> Tap card backs to flip · Tap flipped cards to inspect 3D
                    </span>
                  </>
                )
              ) : unlocked && !isMultiMode ? (
                lang === "zh" ? (
                  <>
                    <strong className="text-[#f2c14e]">360° 预览：</strong>拖动旋转 · 点击卡片查看大图
                  </>
                ) : (
                  <>
                    <strong className="text-[#f2c14e]">360° Preview:</strong> Drag to tilt · Click card to enlarge
                  </>
                )
              ) : lang === "zh" ? (
                <>
                  <span className="sm:hidden">
                    <strong className="text-[#f2c14e]">沿虚线撕开</strong> · 拖动袋身旋转
                  </span>
                  <span className="hidden sm:inline">
                    <strong className="text-[#f2c14e]">顶部撕口：</strong>沿虚线拖动（松手停驻） ·{" "}
                    <strong className="text-[#f2c14e]">袋身：</strong>任意拖动 360° 旋转
                  </span>
                </>
              ) : (
                <>
                  <span className="sm:hidden">
                    <strong className="text-[#f2c14e]">Slide seam</strong> · Drag 360°
                  </span>
                  <span className="hidden sm:inline">
                    <strong className="text-[#f2c14e]">Top Seam:</strong> Drag along the dotted line ·{" "}
                    <strong className="text-[#f2c14e]">Body:</strong> Drag 360°
                  </span>
                </>
              )}
            </div>
          )}
          {mode === "pack" && !unlocked && tearPct < 100 && (
            <button
              type="button"
              onClick={() => controllerRef.current?.autoTear()}
              className="pointer-events-auto shrink-0 whitespace-nowrap px-btn px-btn-gold text-xs px-3 sm:px-4 py-2"
            >
              {lang === "zh" ? "一键拆包 ▸" : "OPEN PACK ▸"}
            </button>
          )}
          {unlocked && unlockedAction && (
            <div className="pointer-events-auto shrink-0 ml-auto">{unlockedAction}</div>
          )}
          {isMultiMode && multiReady && multiFlippedCount < 5 && (
            <button
              type="button"
              onClick={() => controllerRef.current?.revealAllMulti()}
              className="pointer-events-auto shrink-0 whitespace-nowrap px-btn px-btn-gold text-xs px-3 sm:px-3.5 py-1.5"
            >
              ⚡ {lang === "zh" ? `一键全开 (剩 ${5 - multiFlippedCount})` : `REVEAL ALL (${5 - multiFlippedCount})`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
