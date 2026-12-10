import { ImageResponse } from "next/og";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { RARITY_LABELS } from "@/lib/cards";
import { getDexCardById } from "@/lib/cardDex";
import { BESPOKE_CARD_IDS, CARD_ART_VERSION, formatCardArtFilename } from "@/lib/cardArt";
import { buildCachedPngResponse, PngLruCache } from "@/lib/pngCache";
import {
  drawAccessoryPixels,
  PIXEL_SPRITES,
  resolveComposedPalette,
  SCENE_BG_COLORS,
  type ComposedVisual,
} from "@/components/pixelArt";
import type { Lang } from "@/lib/types";

let cachedFont: ArrayBuffer | null = null;
const bespokeArtCache = new Map<number, string | null>();
// All 100 cards x 2 languages = 200 entries (~18 MB total RAM) fit permanently in memory!
const cardPngCache = new PngLruCache(220);

function getSubsetFont(): ArrayBuffer | null {
  if (cachedFont) return cachedFont;
  try {
    const p = path.join(process.cwd(), "public", "fonts", "elfpack-zh-subset.ttf");
    const buf = fs.readFileSync(p);
    cachedFont = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    return cachedFont;
  } catch {
    return null;
  }
}

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const len = data.length;
  const out = new Uint8Array(12 + len);
  const view = new DataView(out.buffer);
  view.setUint32(0, len, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crc = crc32(out.subarray(4, 8 + len));
  view.setUint32(8 + len, crc, false);
  return out;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function renderComposedPngDataUrl(visual: ComposedVisual): string {
  const sceneMeta = SCENE_BG_COLORS[visual.scene];
  const sprite = PIXEL_SPRITES[visual.archetype];
  const palette = resolveComposedPalette(visual.archetype, visual.paletteVariant);

  const rows = sprite.grid.length;
  const cols = sprite.grid[0].length;
  const padX = 6;
  const padTop = 3;
  const padBottom = 1;
  const gridW = cols + padX * 2;
  const gridH = rows + padTop + padBottom;
  const scale = 14;
  const W = gridW * scale;
  const H = gridH * scale;

  const gridRgb: [number, number, number][][] = [];
  const [r0, g0, b0] = hexToRgb(sceneMeta.bg[0]);
  const [r1, g1, b1] = hexToRgb(sceneMeta.bg[1]);

  for (let gy = 0; gy < gridH; gy++) {
    const t = gy / Math.max(1, gridH - 1);
    const floorDarken = gy >= gridH - 4 ? 0.72 : 1.0;
    const br = Math.round((r0 + (r1 - r0) * t) * floorDarken);
    const bgc = Math.round((g0 + (g1 - g0) * t) * floorDarken);
    const bb = Math.round((b0 + (b1 - b0) * t) * floorDarken);

    const rowArr: [number, number, number][] = [];
    for (let gx = 0; gx < gridW; gx++) {
      let rgb: [number, number, number] = [br, bgc, bb];
      for (const [sx, sy, col] of sprite.sparkles) {
        if (sx + 1 === gx && sy + 1 === gy) rgb = hexToRgb(col);
      }
      const sy = gy - padTop;
      const sx = gx - padX;
      if (sy >= 0 && sy < rows && sx >= 0 && sx < cols) {
        const ch = sprite.grid[sy][sx];
        if (ch !== "." && palette[ch]) rgb = hexToRgb(palette[ch]);
      }
      rowArr.push(rgb);
    }
    gridRgb.push(rowArr);
  }

  drawAccessoryPixels((gx, gy, col) => {
    const ax = gx + 1;
    const ay = gy + 1;
    if (ay >= 0 && ay < gridH && ax >= 0 && ax < gridW) {
      gridRgb[ay][ax] = hexToRgb(col);
    }
  }, visual.accessory);

  const raw = new Uint8Array(H * (1 + W * 4));
  for (let gy = 0; gy < gridH; gy++) {
    for (let dy = 0; dy < scale; dy++) {
      const py = gy * scale + dy;
      const rowOff = py * (1 + W * 4);
      raw[rowOff] = 0;
      for (let gx = 0; gx < gridW; gx++) {
        const [pr, pg, pb] = gridRgb[gy][gx];
        for (let dx = 0; dx < scale; dx++) {
          const px = gx * scale + dx;
          const off = rowOff + 1 + px * 4;
          raw[off] = pr;
          raw[off + 1] = pg;
          raw[off + 2] = pb;
          raw[off + 3] = 255;
        }
      }
    }
  }

  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, W, false);
  ihdrView.setUint32(4, H, false);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const compressed = zlib.deflateSync(raw, { level: 6 });

  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const c1 = pngChunk("IHDR", ihdr);
  const c2 = pngChunk("IDAT", compressed);
  const c3 = pngChunk("IEND", new Uint8Array(0));
  const full = new Uint8Array(sig.length + c1.length + c2.length + c3.length);
  full.set(sig, 0);
  full.set(c1, sig.length);
  full.set(c2, sig.length + c1.length);
  full.set(c3, sig.length + c1.length + c2.length);

  return `data:image/png;base64,${Buffer.from(full).toString("base64")}`;
}

function loadBespokeArtDataUrl(cardId: number): string | null {
  if (!BESPOKE_CARD_IDS.has(cardId)) return null;
  if (bespokeArtCache.has(cardId)) return bespokeArtCache.get(cardId) ?? null;
  try {
    const p = path.join(process.cwd(), "public", "cards", formatCardArtFilename(cardId));
    const buf = fs.readFileSync(p);
    const dataUrl = `data:image/jpeg;base64,${buf.toString("base64")}`;
    bespokeArtCache.set(cardId, dataUrl);
    return dataUrl;
  } catch {
    bespokeArtCache.set(cardId, null);
    return null;
  }
}

async function renderCardPngBytes(cardId: number, lang: Lang): Promise<Uint8Array> {
  const dexCard = getDexCardById(cardId);
  const rMeta = RARITY_LABELS[dexCard.rarity];
  const sceneMeta = SCENE_BG_COLORS[dexCard.visual.scene];
  const spritePng = loadBespokeArtDataUrl(dexCard.id) ?? renderComposedPngDataUrl(dexCard.visual);
  const isZh = lang === "zh";

  const frameGradient =
    dexCard.rarity === "NAUGHTY"
      ? "linear-gradient(135deg, #FF4D6D 0%, #FFB703 22%, #2CE8A2 44%, #38BDF8 66%, #A855F7 84%, #FF4D6D 100%)"
      : dexCard.rarity === "UR"
        ? "linear-gradient(135deg, #8F5E08 0%, #F5C542 26%, #FFF7BE 50%, #E39F12 76%, #8A5A06 100%)"
        : dexCard.rarity === "SSR"
          ? "linear-gradient(135deg, #9E4638 0%, #F4A28C 34%, #FFE3D8 56%, #D66C4E 82%, #87382B 100%)"
          : dexCard.rarity === "SR"
            ? "linear-gradient(135deg, #5B6878 0%, #DCE4EE 32%, #FFFFFF 52%, #94A3B8 78%, #475569 100%)"
            : "linear-gradient(135deg, #703E1A 0%, #C87D4B 36%, #E8B080 58%, #7C451E 100%)";

  const badgeBg =
    dexCard.rarity === "NAUGHTY"
      ? "linear-gradient(90deg, #FF4D6D 0%, #F5C542 50%, #38BDF8 100%)"
      : dexCard.rarity === "UR"
        ? "#F5C542"
        : dexCard.rarity === "SSR"
          ? "#F4A28C"
          : dexCard.rarity === "SR"
            ? "#CBD5E1"
            : "#C87D4B";
  const badgeColor = dexCard.rarity === "N" ? "#FFFDF7" : "#0D1117";

  const statList: [string, number, string][] = [
    [isZh ? "暖意 WARMTH" : "WARMTH", dexCard.stats.warm, "#D93829"],
    [isZh ? "整活 CHAOS" : "CHAOS", dexCard.stats.chaos, "#E84A7F"],
    [isZh ? "品位 TASTE" : "TASTE", dexCard.stats.taste, "#1E7F4B"],
    [isZh ? "欧气 LUCK" : "LUCK", dexCard.stats.luck, "#E3A824"],
  ];

  const quote = isZh ? `「${dexCard.quoteZh}」` : `"${dexCard.quoteEn}"`;
  const cardTitle = isZh ? dexCard.nameZh : dexCard.nameEn;
  const cardTag = isZh ? dexCard.tagZh : dexCard.tagEn;
  const visualWeight = (s: string) =>
    Array.from(s).reduce((acc, ch) => acc + (/[\x20-\x7e]/.test(ch) ? 0.6 : 1), 0);
  const titleRowWeight = visualWeight(cardTitle) + visualWeight(cardTag) * 0.68;
  const titleFontSize = isZh
    ? titleRowWeight > 14.5
      ? 30
      : titleRowWeight > 12.5
        ? 34
        : 38
    : titleRowWeight > 17.5
      ? 26
      : titleRowWeight > 15.5
        ? 30
        : titleRowWeight > 13.5
          ? 34
          : 38;
  const quoteFontSize = isZh
    ? visualWeight(quote) > 32
      ? 21
      : 23
    : quote.length > 90
      ? 18
      : quote.length > 72
        ? 20
        : 22;
  const fontData = getSubsetFont();

  const imgRes = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: "26px",
          background: frameGradient,
          fontFamily: fontData ? "ElfPackFont" : "sans-serif",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            background: "#F7F1E1",
            border: "7px solid #0B0F0D",
            borderRadius: "14px",
            padding: "26px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#575246" }}>{dexCard.cardNo}</div>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: "#6B5720",
                  background: "#EFE3BE",
                  border: "2px solid #C4A245",
                  padding: "4px 10px",
                  display: "flex",
                }}
              >
                {rMeta.edition}
              </div>
              <div
                style={{
                  fontSize: 24,
                  fontWeight: 700,
                  background: badgeBg,
                  color: badgeColor,
                  border: "4px solid #0B0F0D",
                  padding: "5px 16px",
                  display: "flex",
                }}
              >
                {isZh ? rMeta.zh : rMeta.en}
              </div>
            </div>
          </div>

          <div
            style={{
              width: "100%",
              height: "430px",
              border: "6px solid #0B0F0D",
              display: "flex",
              overflow: "hidden",
              background: sceneMeta.bg[0],
            }}
          >
            <img src={spritePng} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              gap: "12px",
              borderBottom: "5px solid #0B0F0D",
              paddingBottom: "12px",
            }}
          >
            <div style={{ fontSize: titleFontSize, fontWeight: 700, color: "#141614" }}>
              {cardTitle}
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#1E7F4B", flexShrink: 0 }}>
              {isZh ? dexCard.tagZh : dexCard.tagEn}
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "16px" }}>
            {statList.map(([label, val, col]) => (
              <div
                key={label}
                style={{ width: "47%", display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, color: "#3E3B33" }}>
                  <span>{label}</span>
                  <span>{val * 12}</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: "4px",
                    background: "#E2DAC6",
                    border: "3px solid #0B0F0D",
                    padding: "4px",
                  }}
                >
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <div
                      key={idx}
                      style={{
                        flex: 1,
                        height: "16px",
                        background: idx < val ? col : "#CFC6B0",
                      }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              background: "#EDE5D0",
              border: "4px solid #0B0F0D",
              padding: "16px 20px",
              fontSize: quoteFontSize,
              lineHeight: 1.4,
              color: "#26241F",
              display: "flex",
            }}
          >
            {quote}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 18,
              color: "#6B6556",
            }}
          >
            <span>ELFPACK.ISALEAFA.CV</span>
            <span>
              {isZh
                ? `图鉴 #${String(dexCard.id).padStart(3, "0")}/100 · 2026 圣诞典藏`
                : `DEX #${String(dexCard.id).padStart(3, "0")}/100 · 2026 HOLIDAY ED.`}
            </span>
          </div>
        </div>
      </div>
    ),
    {
      width: 750,
      height: 1050,
      fonts: fontData
        ? [{ name: "ElfPackFont", data: fontData, weight: 700, style: "normal" }]
        : undefined,
    }
  );

  const ab = await imgRes.arrayBuffer();
  return new Uint8Array(ab);
}

export async function renderCardPngResponse(rawCardId: number, lang: Lang): Promise<Response> {
  const cardId = Number.isInteger(rawCardId) && rawCardId >= 1 && rawCardId <= 100 ? rawCardId : 42;
  const cacheKey = `${cardId}:${lang}:v${CARD_ART_VERSION}`;
  const { bytes, cacheState } = await cardPngCache.getOrRender(cacheKey, () =>
    renderCardPngBytes(cardId, lang)
  );
  return buildCachedPngResponse(bytes, cacheState);
}
