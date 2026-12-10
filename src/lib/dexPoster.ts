import { CARD_DEX, type DexCardDefinition } from "./cardDex";
import { getBespokeCardArtUrl, getCardAtlasRect, getLoadedCardAtlas, preloadCardAtlas } from "./cardArt";
import { RARITY_LABELS } from "./cards";
import { getDexRankTitle, getTotalSpareCount, type DexStoreMap } from "./collection";
import {
  MBTI_QUESTIONS,
  scoreHolidayMbti,
  type HolidayMbtiProfile,
  type LikertScore,
} from "./holidayMbti";
import { drawComposedSceneToCanvas, drawPixelGrid, PACK_TREE_GRID, PACK_TREE_PALETTE } from "@/components/pixelArt";
import type { Lang, Rarity } from "./types";

const MBTI_STORAGE_KEY = "elfpack_mbti_v2";

const RARITY_ORDER: Rarity[] = ["NAUGHTY", "UR", "SSR", "SR", "N"];
const RARITY_PRIORITY: Record<Rarity, number> = {
  NAUGHTY: 0,
  UR: 1,
  SSR: 2,
  SR: 3,
  N: 4,
};

export interface RarityBreakdownItem {
  rarity: Rarity;
  owned: number;
  total: number;
}

export interface FeaturedPosterCard {
  card: DexCardDefinition;
  count: number;
}

export interface DexPosterSummary {
  unlockedCount: number;
  totalCards: number;
  pct: number;
  totalSpares: number;
  rank: { en: string; zh: string };
  rarityBreakdown: RarityBreakdownItem[];
  featuredCards: FeaturedPosterCard[];
}

export function buildDexPosterSummary(store: DexStoreMap, maxFeatured = 6): DexPosterSummary {
  const totals: Record<Rarity, number> = { NAUGHTY: 0, UR: 0, SSR: 0, SR: 0, N: 0 };
  const owned: Record<Rarity, number> = { NAUGHTY: 0, UR: 0, SSR: 0, SR: 0, N: 0 };
  const ownedCards: FeaturedPosterCard[] = [];

  for (const card of CARD_DEX) {
    totals[card.rarity] += 1;
    const rec = store[String(card.id)];
    if (rec && rec.count > 0) {
      owned[card.rarity] += 1;
      ownedCards.push({ card, count: rec.count });
    }
  }

  ownedCards.sort((a, b) => {
    const rDiff = RARITY_PRIORITY[a.card.rarity] - RARITY_PRIORITY[b.card.rarity];
    if (rDiff !== 0) return rDiff;
    const cDiff = b.count - a.count;
    if (cDiff !== 0) return cDiff;
    return a.card.id - b.card.id;
  });

  const unlockedCount = ownedCards.length;
  const totalCards = CARD_DEX.length;

  return {
    unlockedCount,
    totalCards,
    pct: Math.round((unlockedCount / totalCards) * 100),
    totalSpares: getTotalSpareCount(store),
    rank: getDexRankTitle(unlockedCount),
    rarityBreakdown: RARITY_ORDER.map((rarity) => ({
      rarity,
      owned: owned[rarity],
      total: totals[rarity],
    })),
    featuredCards: ownedCards.slice(0, maxFeatured),
  };
}

function isValidLikertScore(v: unknown): v is LikertScore {
  return v === -2 || v === -1 || v === 0 || v === 1 || v === 2;
}

export function readSavedHolidayMbtiProfile(): HolidayMbtiProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(MBTI_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { answers?: Record<string, unknown> };
    if (!parsed || typeof parsed.answers !== "object" || !parsed.answers) return null;
    const valid: Record<string, LikertScore> = {};
    for (const q of MBTI_QUESTIONS) {
      const val = parsed.answers[q.id];
      if (!isValidLikertScore(val)) return null;
      valid[q.id] = val;
    }
    return scoreHolidayMbti(valid).profile;
  } catch {
    return null;
  }
}

function loadImageWithTimeout(url: string, timeoutMs = 1600): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    let settled = false;
    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };
    const timer = window.setTimeout(() => finish(null), timeoutMs);
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = url;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fillRarityBorder(
  ctx: CanvasRenderingContext2D,
  rarity: Rarity,
  x: number,
  y: number,
  w: number,
  h: number
): CanvasGradient {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  if (rarity === "NAUGHTY") {
    g.addColorStop(0, "#FF4D6D");
    g.addColorStop(0.25, "#FFB703");
    g.addColorStop(0.5, "#2CE8A2");
    g.addColorStop(0.75, "#38BDF8");
    g.addColorStop(1, "#A855F7");
  } else if (rarity === "UR") {
    g.addColorStop(0, "#8F5E08");
    g.addColorStop(0.3, "#F5C542");
    g.addColorStop(0.52, "#FFF7BE");
    g.addColorStop(0.78, "#D99816");
    g.addColorStop(1, "#8A5A06");
  } else if (rarity === "SSR") {
    g.addColorStop(0, "#9E4638");
    g.addColorStop(0.35, "#F4A28C");
    g.addColorStop(0.58, "#FFE3D8");
    g.addColorStop(1, "#87382B");
  } else if (rarity === "SR") {
    g.addColorStop(0, "#5B6878");
    g.addColorStop(0.38, "#DCE4EE");
    g.addColorStop(0.58, "#FFFFFF");
    g.addColorStop(1, "#475569");
  } else {
    g.addColorStop(0, "#703E1A");
    g.addColorStop(0.45, "#C87D4B");
    g.addColorStop(0.68, "#E8B080");
    g.addColorStop(1, "#7C451E");
  }
  return g;
}

function rarityInnerColors(rarity: Rarity): [string, string] {
  switch (rarity) {
    case "NAUGHTY":
      return ["#261130", "#13091B"];
    case "UR":
      return ["#2B2008", "#140F05"];
    case "SSR":
      return ["#2D1615", "#150A0A"];
    case "SR":
      return ["#1C242E", "#0E1319"];
    default:
      return ["#231810", "#130D09"];
  }
}

function rarityPillColor(rarity: Rarity): { bg: string; fg: string; border: string } {
  switch (rarity) {
    case "NAUGHTY":
      return { bg: "#32143B", fg: "#F9A8D4", border: "#C084FC" };
    case "UR":
      return { bg: "#2E2308", fg: "#FFE599", border: "#F5C542" };
    case "SSR":
      return { bg: "#301716", fg: "#FFD4C6", border: "#F4A28C" };
    case "SR":
      return { bg: "#1B2530", fg: "#E2E8F0", border: "#94A3B8" };
    default:
      return { bg: "#251910", fg: "#F3CCA9", border: "#C87D4B" };
  }
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

export async function renderDexPosterDataUrl({
  store,
  lang,
  mbtiProfile,
  collectorName,
}: {
  store: DexStoreMap;
  lang: Lang;
  mbtiProfile?: HolidayMbtiProfile | null;
  collectorName?: string;
}): Promise<string> {
  const isZh = lang === "zh";
  const summary = buildDexPosterSummary(store, 6);

  // Best-effort preload atlas + featured bespoke art so cards look razor-sharp
  const atlas = getLoadedCardAtlas() ?? (await preloadCardAtlas());
  const bespokeImages = new Map<number, HTMLImageElement>();
  await Promise.all(
    summary.featuredCards.map(async ({ card }) => {
      const url = getBespokeCardArtUrl(card.id);
      if (!url) return;
      const img = await loadImageWithTimeout(url);
      if (img) bespokeImages.set(card.id, img);
    })
  );

  const hasPixelFont =
    typeof document !== "undefined" &&
    document.fonts.check('40px "ElfPack UI Pixel"', isZh ? "精灵卡包收藏战绩" : "ELFPACK VAULT");
  const displayFont = hasPixelFont
    ? '"ElfPack UI Pixel", "PingFang SC", "Microsoft YaHei", sans-serif'
    : '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
  const monoFont = 'ui-monospace, "SFMono-Regular", Menlo, monospace';
  const bodyFont = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif';

  const W = 1080;
  const H = 1560;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // 1. Deep pine cabinet background + subtle festive glows + pixel grid dots
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#10241C");
  bg.addColorStop(0.55, "#0B1712");
  bg.addColorStop(1, "#060E0B");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glows: [number, number, number, string][] = [
    [160, 100, 480, "rgba(217, 56, 41, 0.16)"],
    [920, 140, 460, "rgba(30, 127, 75, 0.22)"],
    [540, 1420, 520, "rgba(242, 193, 78, 0.10)"],
  ];
  for (const [gx, gy, gr, col] of glows) {
    const rg = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    rg.addColorStop(0, col);
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.fillStyle = "rgba(242, 193, 78, 0.055)";
  for (let y = 24; y < H; y += 24) {
    for (let x = 24; x < W; x += 24) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Outer pixel cabinet border & candy-cane top rule
  const stripeColors = ["#D93829", "#F7F1E1", "#1E7F4B", "#F7F1E1"];
  const stripeWidths = [24, 12, 24, 12];
  let sx = 0;
  let si = 0;
  while (sx < W) {
    ctx.fillStyle = stripeColors[si % 4];
    const sw = stripeWidths[si % 4];
    ctx.fillRect(sx, 0, sw, 10);
    sx += sw;
    si += 1;
  }

  // 2. Header Brand & Title
  ctx.textAlign = "left";
  ctx.fillStyle = "#F2C14E";
  ctx.font = `bold 22px ${monoFont}`;
  ctx.fillText("ELFPACK 2026  ·  100-CARD COLLECTOR VAULT", 60, 74);

  const cleanName = collectorName?.trim();
  const posterTitle = cleanName
    ? isZh
      ? `${cleanName} 的圣诞百卡战绩`
      : `${cleanName}'s Holiday Vault`
    : isZh
      ? "我的精灵卡包 · 收藏战绩单"
      : "My ElfPack · Collector Showcase";

  ctx.font = `400 50px ${displayFont}`;
  const fittedTitle = truncateText(ctx, posterTitle, W - 120);
  ctx.fillStyle = "#070C09";
  ctx.fillText(fittedTitle, 64, 146);
  ctx.fillStyle = "#F7F1E1";
  ctx.fillText(fittedTitle, 60, 142);

  // 3. Vault Stats Panel
  const panelX = 60;
  const panelY = 178;
  const panelW = W - 120;
  const panelH = 292;
  drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 20);
  const pGrad = ctx.createLinearGradient(0, panelY, 0, panelY + panelH);
  pGrad.addColorStop(0, "rgba(18, 39, 29, 0.96)");
  pGrad.addColorStop(1, "rgba(9, 19, 14, 0.96)");
  ctx.fillStyle = pGrad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#29523F";
  ctx.stroke();

  // Count + Rank + MBTI Badge
  ctx.fillStyle = "#F2C14E";
  ctx.font = `900 66px ${monoFont}`;
  ctx.fillText(String(summary.unlockedCount), panelX + 34, panelY + 86);
  const numW = ctx.measureText(String(summary.unlockedCount)).width;
  ctx.fillStyle = "#7EA592";
  ctx.font = `700 34px ${monoFont}`;
  ctx.fillText(`/ ${summary.totalCards}`, panelX + 46 + numW, panelY + 84);

  // Percentage on right
  ctx.textAlign = "right";
  ctx.fillStyle = "#9EC0AF";
  ctx.font = `700 24px ${monoFont}`;
  ctx.fillText(`${summary.pct}% COMPLETE`, panelX + panelW - 34, panelY + 52);
  if (summary.totalSpares > 0) {
    ctx.fillStyle = "#FFE599";
    ctx.font = `700 20px ${bodyFont}`;
    ctx.fillText(
      isZh ? `🎁 可赠余卡 ${summary.totalSpares} 张` : `🎁 ${summary.totalSpares} SPARES TO GIFT`,
      panelX + panelW - 34,
      panelY + 86
    );
  }
  ctx.textAlign = "left";

  // Rank & optional Holiday MBTI pill row
  let pillCursorX = panelX + 34;
  const pillY = panelY + 108;
  const drawTagPill = (text: string, bgCol: string, borderCol: string, fgCol: string) => {
    ctx.font = `700 21px ${bodyFont}`;
    const tw = ctx.measureText(text).width;
    const pw = tw + 28;
    drawRoundedRect(ctx, pillCursorX, pillY, pw, 38, 8);
    ctx.fillStyle = bgCol;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = borderCol;
    ctx.stroke();
    ctx.fillStyle = fgCol;
    ctx.fillText(text, pillCursorX + 14, pillY + 26);
    pillCursorX += pw + 14;
  };

  drawTagPill(
    `★ ${isZh ? summary.rank.zh : summary.rank.en}`,
    "#102B1F",
    "#3EE07F",
    "#86EFAC"
  );
  if (mbtiProfile) {
    drawTagPill(
      `✦ ${mbtiProfile.code} · ${isZh ? mbtiProfile.nameZh : mbtiProfile.nameEn}`,
      "#291E0B",
      "#F2C14E",
      "#FFE599"
    );
  }

  // Pixel Progress Bar
  const barX = panelX + 34;
  const barY = panelY + 166;
  const barW = panelW - 68;
  const barH = 26;
  ctx.fillStyle = "#07100C";
  ctx.fillRect(barX, barY, barW, barH);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#264B3A";
  ctx.strokeRect(barX, barY, barW, barH);
  const fillW = Math.round(((barW - 8) * Math.max(summary.unlockedCount > 0 ? 2 : 0, summary.pct)) / 100);
  if (fillW > 0) {
    const progGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    progGrad.addColorStop(0, "#1E7F4B");
    progGrad.addColorStop(0.55, "#3EE07F");
    progGrad.addColorStop(1, "#F2C14E");
    ctx.fillStyle = progGrad;
    ctx.fillRect(barX + 4, barY + 4, fillW, barH - 8);
  }

  // 5-Tier Rarity Breakdown strip
  const tierGap = 12;
  const tierW = (barW - tierGap * 4) / 5;
  const tierY = panelY + 212;
  const tierH = 56;
  summary.rarityBreakdown.forEach((item, idx) => {
    const tx = barX + idx * (tierW + tierGap);
    const style = rarityPillColor(item.rarity);
    drawRoundedRect(ctx, tx, tierY, tierW, tierH, 10);
    ctx.fillStyle = style.bg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = style.border;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = style.fg;
    ctx.font = `700 17px ${bodyFont}`;
    const label = isZh ? RARITY_LABELS[item.rarity].zh : RARITY_LABELS[item.rarity].en;
    ctx.fillText(label, tx + tierW / 2, tierY + 23);

    ctx.fillStyle = "#F7F1E1";
    ctx.font = `900 19px ${monoFont}`;
    ctx.fillText(`${item.owned}/${item.total}`, tx + tierW / 2, tierY + 46);
  });
  ctx.textAlign = "left";

  // 4. Featured Cards Showcase Section (6 slots: 3 cols × 2 rows)
  const gridTitleY = 524;
  ctx.fillStyle = "#F2C14E";
  ctx.font = `400 28px ${displayFont}`;
  ctx.fillText(
    isZh ? "✦ 稀有高光展柜 (TOP 6)" : "✦ RAREST VAULT SHOWCASE (TOP 6)",
    60,
    gridTitleY
  );
  ctx.textAlign = "right";
  ctx.fillStyle = "#87AC9A";
  ctx.font = `700 18px ${bodyFont}`;
  ctx.fillText(
    isZh ? "按稀有度自动精选展示" : "Sorted by rarity & copies",
    W - 60,
    gridTitleY - 2
  );
  ctx.textAlign = "left";

  const cols = 3;
  const gapX = 24;
  const gapY = 24;
  const cardW = Math.floor((W - 120 - gapX * (cols - 1)) / cols);
  const cardH = 408;
  const gridStartY = 550;

  for (let i = 0; i < 6; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = 60 + col * (cardW + gapX);
    const cy = gridStartY + row * (cardH + gapY);
    const entry = summary.featuredCards[i];

    if (!entry) {
      // Mystery locked showcase slot (zero info leak)
      drawRoundedRect(ctx, cx, cy, cardW, cardH, 16);
      ctx.fillStyle = "#0A1611";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#1E3A2D";
      ctx.stroke();

      ctx.fillStyle = "#0F2219";
      ctx.fillRect(cx + 18, cy + 56, cardW - 36, 224);
      ctx.strokeStyle = "#1F3F30";
      ctx.lineWidth = 2;
      ctx.strokeRect(cx + 18, cy + 56, cardW - 36, 224);

      ctx.textAlign = "center";
      ctx.fillStyle = "#2E5643";
      ctx.font = `900 84px ${monoFont}`;
      ctx.fillText("?", cx + cardW / 2, cy + 196);
      ctx.fillStyle = "#6F9482";
      ctx.font = `700 18px ${monoFont}`;
      ctx.fillText(isZh ? "待解锁展位" : "LOCKED SLOT", cx + cardW / 2, cy + 344);
      ctx.textAlign = "left";
      continue;
    }

    const { card, count } = entry;
    const rMeta = RARITY_LABELS[card.rarity];

    // Outer metallic/rainbow frame
    drawRoundedRect(ctx, cx, cy, cardW, cardH, 16);
    ctx.fillStyle = fillRarityBorder(ctx, card.rarity, cx, cy, cardW, cardH);
    ctx.fill();

    // Inner dark card panel
    drawRoundedRect(ctx, cx + 6, cy + 6, cardW - 12, cardH - 12, 12);
    const [inTop, inBot] = rarityInnerColors(card.rarity);
    const innerG = ctx.createLinearGradient(0, cy + 6, 0, cy + cardH - 6);
    innerG.addColorStop(0, inTop);
    innerG.addColorStop(1, inBot);
    ctx.fillStyle = innerG;
    ctx.fill();

    // Top row: Card #ID + Rarity badge
    ctx.fillStyle = "#D8CFC0";
    ctx.font = `700 18px ${monoFont}`;
    ctx.fillText(`#${String(card.id).padStart(3, "0")}`, cx + 18, cy + 36);

    const badgeText = isZh ? rMeta.zh : rMeta.en;
    ctx.font = `900 16px ${bodyFont}`;
    const badgeW = Math.max(76, ctx.measureText(badgeText).width + 20);
    const badgeX = cx + cardW - 18 - badgeW;
    const pill = rarityPillColor(card.rarity);
    drawRoundedRect(ctx, badgeX, cy + 16, badgeW, 28, 6);
    ctx.fillStyle = pill.bg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = pill.border;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = pill.fg;
    ctx.fillText(badgeText, badgeX + badgeW / 2, cy + 36);
    ctx.textAlign = "left";

    // Card Artwork Window (4:3)
    const artX = cx + 18;
    const artY = cy + 56;
    const artW = cardW - 36;
    const artH = Math.round((artW * 3) / 4);
    const fullImg = bespokeImages.get(card.id);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (fullImg) {
      ctx.drawImage(fullImg, artX, artY, artW, artH);
    } else if (atlas && getBespokeCardArtUrl(card.id)) {
      const { sx: asx, sy: asy, sw: asw, sh: ash } = getCardAtlasRect(card.id);
      ctx.drawImage(atlas, asx, asy, asw, ash, artX, artY, artW, artH);
    } else {
      drawComposedSceneToCanvas(ctx, card.visual, artX, artY, artW, artH);
    }
    ctx.restore();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#070C09";
    ctx.strokeRect(artX, artY, artW, artH);

    // Card Name & Tag & Copy Count
    const nameY = artY + artH + 40;
    ctx.fillStyle = "#F7F1E1";
    ctx.font = `900 23px ${bodyFont}`;
    const rawName = isZh ? card.nameZh : card.nameEn;
    ctx.fillText(truncateText(ctx, rawName, cardW - 36), cx + 18, nameY);

    ctx.fillStyle = "#6EE7A8";
    ctx.font = `700 17px ${bodyFont}`;
    ctx.fillText(isZh ? card.tagZh : card.tagEn, cx + 18, nameY + 30);

    if (count > 1) {
      ctx.textAlign = "right";
      ctx.fillStyle = "#F2C14E";
      ctx.font = `900 20px ${monoFont}`;
      ctx.fillText(`×${count}`, cx + cardW - 18, nameY + 30);
      ctx.textAlign = "left";
    }

    // Mini quote / secondary name line
    ctx.fillStyle = "#8FB6A3";
    ctx.font = `700 15px ${monoFont}`;
    const subName = isZh ? card.nameEn : card.nameZh;
    ctx.fillText(truncateText(ctx, subName, cardW - 36), cx + 18, cy + cardH - 22);
  }

  // 5. Retro Footer
  const footerY = H - 122;
  ctx.strokeStyle = "#1E3A2D";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(60, footerY);
  ctx.lineTo(W - 60, footerY);
  ctx.stroke();

  drawPixelGrid(ctx, PACK_TREE_GRID, PACK_TREE_PALETTE, 62, footerY + 22, 4);

  ctx.fillStyle = "#F2C14E";
  ctx.font = `900 24px ${monoFont}`;
  ctx.fillText("ELFPACK 2026", 136, footerY + 56);
  ctx.fillStyle = "#8FB6A3";
  ctx.font = `700 18px ${bodyFont}`;
  ctx.fillText(
    isZh ? "复古圣诞 3D 精灵卡包 · 100 张百卡收藏图鉴" : "3D Retro Holiday Foil Packs · 100-Card Dex",
    136,
    footerY + 86
  );

  // Decorative barcode + date on right
  const todayStr = new Date().toISOString().slice(0, 10);
  ctx.textAlign = "right";
  ctx.fillStyle = "#7BA18E";
  ctx.font = `700 18px ${monoFont}`;
  ctx.fillText(`SERIES 2026 · ${todayStr}`, W - 60, footerY + 86);

  ctx.fillStyle = "#D8E6DF";
  let bx = W - 268;
  [4, 2, 6, 2, 3, 5, 2, 2, 7, 3, 2, 4, 6, 2, 3, 2, 5, 3, 4, 2, 6].forEach((w, idx) => {
    if (idx % 2 === 0) ctx.fillRect(bx, footerY + 26, w * 2.4, 30);
    bx += w * 2.4 + 2.5;
  });

  return canvas.toDataURL("image/png");
}
