import { ImageResponse } from "next/og";
import fs from "node:fs";
import path from "node:path";
import {
  getMbtiProfile,
  HOLIDAY_MBTI_PROFILES,
  type HolidayMbtiCode,
} from "@/lib/holidayMbti";
import { CARD_ART_VERSION, formatCardArtFilename } from "@/lib/cardArt";
import { buildCachedPngResponse, PngLruCache } from "@/lib/pngCache";
import type { Lang } from "@/lib/types";

let cachedFont: ArrayBuffer | null = null;
const artDataUrlCache = new Map<number, string | null>();
const mbtiPngCache = new PngLruCache(160);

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

function loadCardArtDataUrl(cardId: number): string | null {
  if (artDataUrlCache.has(cardId)) return artDataUrlCache.get(cardId) ?? null;
  try {
    const p = path.join(process.cwd(), "public", "cards", formatCardArtFilename(cardId));
    const buf = fs.readFileSync(p);
    const url = `data:image/jpeg;base64,${buf.toString("base64")}`;
    artDataUrlCache.set(cardId, url);
    return url;
  } catch {
    artDataUrlCache.set(cardId, null);
    return null;
  }
}

function parseAxisPct(raw: string | number | null | undefined, defaultLeftWins: boolean): number {
  if (raw !== null && raw !== undefined && raw !== "") {
    const n = Number(raw);
    if (Number.isFinite(n)) {
      return Math.max(12, Math.min(88, Math.round(n)));
    }
  }
  return defaultLeftWins ? 76 : 24;
}

function frameGradientForAccent(accent: string): string {
  switch (accent.toUpperCase()) {
    case "#FF4D6D":
      return "linear-gradient(135deg, #9F1239 0%, #FF4D6D 35%, #FDE047 65%, #FB7185 100%)";
    case "#56CFE1":
    case "#38BDF8":
      return "linear-gradient(135deg, #0E4D64 0%, #38BDF8 35%, #E0F7FA 58%, #0284C7 85%, #0C4A6E 100%)";
    case "#3EE07F":
      return "linear-gradient(135deg, #115E38 0%, #3EE07F 36%, #D1FAE5 58%, #15803D 84%, #064E3B 100%)";
    case "#A855F7":
      return "linear-gradient(135deg, #581C87 0%, #A855F7 36%, #F3E8FF 58%, #7E22CE 84%, #3B0764 100%)";
    case "#F4A28C":
      return "linear-gradient(135deg, #9E4638 0%, #F4A28C 34%, #FFE3D8 56%, #D66C4E 82%, #87382B 100%)";
    default:
      return "linear-gradient(135deg, #8F5E08 0%, #F5C542 28%, #FFF7BE 52%, #E39F12 76%, #8A5A06 100%)";
  }
}

export interface MbtiPngParams {
  code?: string | null;
  lang: Lang;
  cp?: string | number | null;
  wk?: string | number | null;
  el?: string | number | null;
  gm?: string | number | null;
}

async function renderMbtiPngBytes(params: {
  code: HolidayMbtiCode;
  lang: Lang;
  cpLeft: number;
  wkLeft: number;
  elLeft: number;
  gmLeft: number;
}): Promise<Uint8Array> {
  const { code, lang, cpLeft, wkLeft, elLeft, gmLeft } = params;
  const isZh = lang === "zh";
  const profile = getMbtiProfile(code);
  const bestMatch = HOLIDAY_MBTI_PROFILES[profile.bestMatchCode];
  const chaosRival = HOLIDAY_MBTI_PROFILES[profile.chaosRivalCode];

  const artDataUrl = loadCardArtDataUrl(profile.signatureCardId);
  const fontData = getSubsetFont();

  const axes = [
    {
      leftCode: "C",
      rightCode: "P",
      leftLabel: isZh ? "宅家暖炉" : "COZY",
      rightLabel: isZh ? "狂欢社交" : "PARTY",
      leftPct: cpLeft,
      rightPct: 100 - cpLeft,
      color: "#D93829",
    },
    {
      leftCode: "W",
      rightCode: "K",
      leftLabel: isZh ? "走心仪式" : "WARM",
      rightLabel: isZh ? "抽象整活" : "CHAOS",
      leftPct: wkLeft,
      rightPct: 100 - wkLeft,
      color: "#E84A7F",
    },
    {
      leftCode: "E",
      rightCode: "L",
      leftLabel: isZh ? "提前稳妥" : "EARLY",
      rightLabel: isZh ? "压哨极限" : "CLUTCH",
      leftPct: elLeft,
      rightPct: 100 - elLeft,
      color: "#1E7F4B",
    },
    {
      leftCode: "G",
      rightCode: "M",
      leftLabel: isZh ? "暖心好物" : "GIFT",
      rightLabel: isZh ? "难忘体验" : "MEMORY",
      leftPct: gmLeft,
      rightPct: 100 - gmLeft,
      color: "#D99116",
    },
  ];

  const titleText = isZh ? profile.nameZh : profile.nameEn;
  const taglineText = isZh ? profile.taglineZh : profile.taglineEn;
  const descText = isZh ? profile.descZh : profile.descEn;
  const tipText = isZh ? profile.vibeTipZh : profile.vibeTipEn;
  const tags = isZh ? profile.tagsZh : profile.tagsEn;

  const imgRes = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: "24px",
          background: frameGradientForAccent(profile.accentHex),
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
            padding: "24px 26px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#1E7F4B" }}>
                {isZh ? "ELFPACK // 2026 圣诞人格诊断书" : "ELFPACK // 2026 HOLIDAY MBTI"}
              </div>
              <div style={{ fontSize: 15, color: "#6B6556", marginTop: "2px" }}>
                {isZh
                  ? `专属像素图腾 #${String(profile.signatureCardId).padStart(3, "0")}`
                  : `SIGNATURE PIXEL TOTEM #${String(profile.signatureCardId).padStart(3, "0")}`}
              </div>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "#0B1712",
                color: profile.accentHex,
                border: "4px solid #0B0F0D",
                padding: "6px 18px",
                fontSize: 32,
                fontWeight: 700,
                letterSpacing: "4px",
              }}
            >
              {code}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              gap: "20px",
              alignItems: "center",
              borderTop: "4px solid #0B0F0D",
              borderBottom: "4px solid #0B0F0D",
              padding: "18px 0",
            }}
          >
            <div
              style={{
                width: "244px",
                height: "184px",
                border: "5px solid #0B0F0D",
                background: "#13221C",
                display: "flex",
                flexShrink: 0,
                overflow: "hidden",
              }}
            >
              {artDataUrl ? (
                <img
                  src={artDataUrl}
                  alt=""
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#F5C542",
                    fontSize: 44,
                    fontWeight: 700,
                  }}
                >
                  {code}
                </div>
              )}
            </div>

            <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: "10px" }}>
              <div
                style={{
                  fontSize: isZh ? 36 : titleText.length > 20 ? 28 : 32,
                  fontWeight: 700,
                  color: "#141614",
                  lineHeight: 1.15,
                }}
              >
                {titleText}
              </div>
              <div style={{ fontSize: isZh ? 19 : 17, color: "#4D483E", lineHeight: 1.35 }}>
                {taglineText}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "2px" }}>
                {tags.map((tg) => (
                  <div
                    key={tg}
                    style={{
                      fontSize: 16,
                      fontWeight: 700,
                      color: "#12422B",
                      background: "#DDF3E4",
                      border: "2px solid #1E7F4B",
                      padding: "3px 10px",
                      display: "flex",
                    }}
                  >
                    {tg}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {axes.map((ax) => {
              const leftWins = ax.leftPct >= ax.rightPct;
              const filledLeft = Math.round((ax.leftPct / 100) * 12);
              return (
                <div key={ax.leftCode} style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: 18,
                      fontWeight: 700,
                    }}
                  >
                    <span style={{ color: leftWins ? "#0B0F0D" : "#7B7465" }}>
                      {`${ax.leftCode} · ${ax.leftLabel} ${ax.leftPct}%`}
                    </span>
                    <span style={{ color: !leftWins ? "#0B0F0D" : "#7B7465" }}>
                      {`${ax.rightPct}% ${ax.rightLabel} · ${ax.rightCode}`}
                    </span>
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
                    {Array.from({ length: 12 }).map((_, idx) => {
                      const isLeftSeg = idx < filledLeft;
                      const bg = leftWins
                        ? isLeftSeg
                          ? ax.color
                          : "#CFC6B0"
                        : !isLeftSeg
                          ? ax.color
                          : "#CFC6B0";
                      return (
                        <div
                          key={idx}
                          style={{
                            flex: 1,
                            height: "15px",
                            background: bg,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              background: "#EDE5D0",
              border: "4px solid #0B0F0D",
              padding: "14px 18px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            <div style={{ fontSize: isZh ? 19 : 17, lineHeight: 1.42, color: "#1F1D18" }}>
              {descText}
            </div>
            <div style={{ fontSize: isZh ? 16 : 15, color: "#1E7F4B", fontWeight: 700 }}>
              {tipText}
            </div>
          </div>

          <div style={{ display: "flex", gap: "14px" }}>
            <div
              style={{
                flex: 1,
                background: "#E5F5EB",
                border: "3px solid #0B0F0D",
                padding: "10px 14px",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 700, color: "#1E7F4B" }}>
                {isZh ? "最佳圣诞搭子" : "BEST HOLIDAY BUDDY"}
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: "#141614", display: "flex" }}>
                {`${bestMatch.code} · ${isZh ? bestMatch.nameZh : bestMatch.nameEn}`}
              </div>
            </div>

            <div
              style={{
                flex: 1,
                background: "#FCEAE8",
                border: "3px solid #0B0F0D",
                padding: "10px 14px",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 700, color: "#C8281D" }}>
                {isZh ? "欢喜整活冤家" : "CHAOS RIVAL"}
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: "#141614", display: "flex" }}>
                {`${chaosRival.code} · ${isZh ? chaosRival.nameZh : chaosRival.nameEn}`}
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 17,
              color: "#6B6556",
            }}
          >
            <span>ELFPACK.ISALEAFA.CV/QUIZ</span>
            <span>{isZh ? "16 型圣诞人格 · 2026 典藏版" : "16 HOLIDAY MBTI · 2026 EDITION"}</span>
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

export async function renderMbtiPngResponse(input: MbtiPngParams): Promise<Response> {
  const profile = getMbtiProfile(input.code ?? null);
  const code = profile.code;
  const cpLeft = parseAxisPct(input.cp, code[0] === "C");
  const wkLeft = parseAxisPct(input.wk, code[1] === "W");
  const elLeft = parseAxisPct(input.el, code[2] === "E");
  const gmLeft = parseAxisPct(input.gm, code[3] === "G");

  const cacheKey = `${code}:${input.lang}:${cpLeft}:${wkLeft}:${elLeft}:${gmLeft}:v${CARD_ART_VERSION}`;
  const { bytes, cacheState } = await mbtiPngCache.getOrRender(cacheKey, () =>
    renderMbtiPngBytes({ code, lang: input.lang, cpLeft, wkLeft, elLeft, gmLeft })
  );
  return buildCachedPngResponse(bytes, cacheState);
}
