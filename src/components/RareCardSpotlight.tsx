"use client";

import React, { useEffect, useState } from "react";
import { FoilPack3D } from "@/components/FoilPack3D";
import { buildCardPngUrl } from "@/components/CardSharePanel";
import { dexCardToSeed, type DexCardDefinition } from "@/lib/cardDex";
import { RARITY_LABELS } from "@/lib/cards";
import type { Lang, Rarity } from "@/lib/types";

export type SpotlightRarity = "SSR" | "UR" | "NAUGHTY";

export function isSpotlightRarity(r: Rarity | null | undefined): r is SpotlightRarity {
  return r === "SSR" || r === "UR" || r === "NAUGHTY";
}

interface SpotlightTheme {
  flashBg: string;
  flareBar: string;
  coronaBg: string;
  raysBg: string;
  beamBar: string;
  panelBorder: string;
  panelGlow: string;
  badgeClass: string;
  bannerTextClass: string;
  bannerLine: string;
  radarFill: string;
  radarStroke: string;
  starColor: string;
  starsFilled: number;
  emberColors: string[];
  bannerZh: string;
  bannerEn: string;
}

const SPOTLIGHT_THEME: Record<SpotlightRarity, SpotlightTheme> = {
  SSR: {
    flashBg:
      "radial-gradient(circle at 50% 48%, rgba(255,252,248,0.98) 0%, rgba(255,212,196,0.92) 28%, rgba(244,140,165,0.58) 58%, rgba(24,10,12,0) 86%)",
    flareBar:
      "linear-gradient(90deg, transparent 0%, rgba(244,162,140,0.45) 18%, rgba(255,244,238,0.98) 50%, rgba(244,162,140,0.45) 82%, transparent 100%)",
    coronaBg:
      "radial-gradient(circle, rgba(255,246,242,0.92) 0%, rgba(255,186,168,0.68) 28%, rgba(244,122,152,0.34) 52%, rgba(244,122,152,0) 74%)",
    raysBg:
      "repeating-conic-gradient(from 0deg, rgba(255,232,222,0.72) 0deg 6deg, transparent 6deg 18deg, rgba(244,152,140,0.55) 18deg 25deg, transparent 25deg 40deg)",
    beamBar:
      "linear-gradient(90deg, transparent 0%, rgba(255,196,178,0.62) 32%, rgba(255,252,248,0.95) 50%, rgba(255,196,178,0.62) 68%, transparent 100%)",
    panelBorder: "border-[#f4a28c]/70",
    panelGlow: "shadow-[0_0_40px_rgba(244,140,165,0.22),inset_0_1px_0_rgba(255,228,220,0.2)]",
    badgeClass: "bg-gradient-to-r from-[#f4a28c] via-[#ffe3d8] to-[#d97254] text-[#1a0a08] border-[#070c09]",
    bannerTextClass: "text-[#ffd9ce] drop-shadow-[0_0_18px_rgba(244,140,165,0.85)]",
    bannerLine: "linear-gradient(90deg, transparent, rgba(244,162,140,0.85), transparent)",
    radarFill: "rgba(244, 162, 140, 0.36)",
    radarStroke: "#ffd3c6",
    starColor: "#f4a28c",
    starsFilled: 4,
    emberColors: ["#fff5f0", "#ffd3c6", "#f4a28c", "#ff7aa2"],
    bannerZh: "恭喜获得 · 玫瑰金典藏 SSR",
    bannerEn: "CONGRATS · ROSE-GOLD SSR",
  },
  UR: {
    flashBg:
      "radial-gradient(circle at 50% 48%, rgba(255,255,245,1) 0%, rgba(255,238,155,0.96) 28%, rgba(245,180,32,0.68) 58%, rgba(24,16,2,0) 88%)",
    flareBar:
      "linear-gradient(90deg, transparent 0%, rgba(245,197,66,0.6) 15%, rgba(255,254,236,1) 50%, rgba(245,197,66,0.6) 85%, transparent 100%)",
    coronaBg:
      "radial-gradient(circle, rgba(255,254,238,0.98) 0%, rgba(255,222,102,0.82) 28%, rgba(235,162,18,0.42) 54%, rgba(235,162,18,0) 76%)",
    raysBg:
      "repeating-conic-gradient(from 0deg, rgba(255,249,210,0.86) 0deg 7deg, transparent 7deg 17deg, rgba(245,197,66,0.66) 17deg 25deg, transparent 25deg 38deg)",
    beamBar:
      "linear-gradient(90deg, transparent 0%, rgba(245,197,66,0.75) 28%, rgba(255,255,244,1) 50%, rgba(245,197,66,0.75) 72%, transparent 100%)",
    panelBorder: "border-[#f5c542]/80",
    panelGlow: "shadow-[0_0_48px_rgba(245,197,66,0.28),inset_0_1px_0_rgba(255,248,196,0.28)]",
    badgeClass: "bg-gradient-to-r from-[#f5c542] via-[#fff7be] to-[#d99816] text-[#140e02] border-[#070c09]",
    bannerTextClass: "text-[#ffe999] drop-shadow-[0_0_22px_rgba(245,197,66,0.95)]",
    bannerLine: "linear-gradient(90deg, transparent, rgba(245,197,66,0.95), transparent)",
    radarFill: "rgba(245, 197, 66, 0.36)",
    radarStroke: "#fff0a6",
    starColor: "#f5c542",
    starsFilled: 5,
    emberColors: ["#ffffff", "#fff7be", "#f5c542", "#ffaa00"],
    bannerZh: "恭喜获得 · 24K 纯金典藏 UR",
    bannerEn: "CONGRATS · 24K ROYAL GOLD UR",
  },
  NAUGHTY: {
    flashBg:
      "radial-gradient(circle at 50% 48%, rgba(255,255,255,1) 0%, rgba(255,220,245,0.94) 24%, rgba(168,85,247,0.68) 48%, rgba(56,189,248,0.48) 70%, rgba(10,8,22,0) 90%)",
    flareBar:
      "linear-gradient(90deg, transparent 0%, rgba(255,77,109,0.72) 16%, rgba(255,230,109,0.9) 34%, rgba(255,255,255,1) 50%, rgba(56,189,248,0.9) 66%, rgba(168,85,247,0.72) 84%, transparent 100%)",
    coronaBg:
      "radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(255,180,220,0.76) 24%, rgba(168,85,247,0.48) 46%, rgba(56,189,248,0.34) 62%, rgba(56,189,248,0) 78%)",
    raysBg:
      "repeating-conic-gradient(from 0deg, rgba(255,77,109,0.76) 0deg 6deg, transparent 6deg 14deg, rgba(255,183,3,0.78) 14deg 20deg, transparent 20deg 28deg, rgba(44,232,162,0.74) 28deg 34deg, transparent 34deg 42deg, rgba(56,189,248,0.78) 42deg 48deg, transparent 48deg 56deg, rgba(168,85,247,0.8) 56deg 62deg, transparent 62deg 72deg)",
    beamBar:
      "linear-gradient(90deg, transparent 0%, rgba(255,77,109,0.7) 20%, rgba(255,255,255,1) 50%, rgba(56,189,248,0.72) 80%, transparent 100%)",
    panelBorder: "border-[#c084fc]/85",
    panelGlow:
      "shadow-[0_0_52px_rgba(168,85,247,0.36),0_0_26px_rgba(56,189,248,0.24),inset_0_1px_0_rgba(255,255,255,0.26)]",
    badgeClass:
      "bg-gradient-to-r from-[#ff4d6d] via-[#f5c542] to-[#38bdf8] text-[#0b0f0d] border-[#ffffff]",
    bannerTextClass:
      "bg-gradient-to-r from-[#ff8fa3] via-[#fff2a6] via-50% to-[#7dd3fc] bg-clip-text text-transparent drop-shadow-[0_0_24px_rgba(168,85,247,0.95)]",
    bannerLine:
      "linear-gradient(90deg, transparent, #ff4d6d, #f5c542, #2ce8a2, #38bdf8, #a855f7, transparent)",
    radarFill: "rgba(168, 85, 247, 0.36)",
    radarStroke: "#7dd3fc",
    starColor: "#f5c542",
    starsFilled: 5,
    emberColors: ["#ffffff", "#ff4d6d", "#ffb703", "#2ce8a2", "#38bdf8", "#c084fc"],
    bannerZh: "恭喜获得 · 0.1% 彩虹隐藏卡",
    bannerEn: "CONGRATS · 0.1% RAINBOW SECRET",
  },
};

// Deterministic ambient ember sparks rising behind/around the backlit close-up card
const EMBER_SEEDS = Array.from({ length: 24 }, (_, idx) => {
  const leftPct = 8 + ((idx * 37) % 84);
  const bottomPct = 6 + ((idx * 23) % 44);
  const sizePx = idx % 3 === 0 ? 7 : idx % 3 === 1 ? 5 : 4;
  const dur = 2.1 + ((idx * 17) % 18) * 0.1;
  const delay = ((idx * 13) % 24) * 0.11;
  const drift = ((idx % 2 === 0 ? 1 : -1) * (10 + ((idx * 11) % 26)));
  return { leftPct, bottomPct, sizePx, dur, delay, drift };
});

function StatDiamondRadar({
  stats,
  lang,
  fill,
  stroke,
}: {
  stats: DexCardDefinition["stats"];
  lang: Lang;
  fill: string;
  stroke: string;
}) {
  const cx = 86;
  const cy = 76;
  const r = 46;
  const norm = (v: number) => Math.max(0.18, Math.min(1, v / 8));
  const pTop = `${cx},${(cy - r * norm(stats.warm)).toFixed(1)}`;
  const pRight = `${(cx + r * norm(stats.chaos)).toFixed(1)},${cy}`;
  const pBot = `${cx},${(cy + r * norm(stats.taste)).toFixed(1)}`;
  const pLeft = `${(cx - r * norm(stats.luck)).toFixed(1)},${cy}`;

  const ring = (k: number) =>
    `${cx},${(cy - r * k).toFixed(1)} ${(cx + r * k).toFixed(1)},${cy} ${cx},${(cy + r * k).toFixed(1)} ${(cx - r * k).toFixed(1)},${cy}`;

  return (
    <svg viewBox="0 0 172 152" className="w-[152px] h-[134px] shrink-0 mx-auto">
      <polygon points={ring(1)} fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
      <polygon points={ring(0.66)} fill="none" stroke="rgba(255,255,255,0.11)" strokeWidth="1" />
      <polygon points={ring(0.33)} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
      <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      <polygon points={`${pTop} ${pRight} ${pBot} ${pLeft}`} fill={fill} stroke={stroke} strokeWidth="2" />
      {[pTop, pRight, pBot, pLeft].map((pt, idx) => {
        const [x, y] = pt.split(",");
        return <circle key={idx} cx={x} cy={y} r="3" fill={stroke} />;
      })}
      <text x={cx} y={18} textAnchor="middle" fill="#f7f1e1" fontSize="10" fontWeight="700">
        {lang === "zh" ? "暖意" : "WARM"}
      </text>
      <text x={cx + r + 8} y={cy + 4} textAnchor="start" fill="#f7f1e1" fontSize="10" fontWeight="700">
        {lang === "zh" ? "整活" : "CHAOS"}
      </text>
      <text x={cx} y={142} textAnchor="middle" fill="#f7f1e1" fontSize="10" fontWeight="700">
        {lang === "zh" ? "品位" : "TASTE"}
      </text>
      <text x={cx - r - 8} y={cy + 4} textAnchor="end" fill="#f7f1e1" fontSize="10" fontWeight="700">
        {lang === "zh" ? "欧气" : "LUCK"}
      </text>
    </svg>
  );
}

export interface RareSpotlightEntry {
  card: DexCardDefinition;
  isNew: boolean;
  count: number;
}

export function RareCardSpotlight({
  entry,
  lang,
  remainingQueue = 0,
  onClose,
}: {
  entry: RareSpotlightEntry | null;
  lang: Lang;
  remainingQueue?: number;
  onClose: () => void;
}) {
  const [canDismiss, setCanDismiss] = useState(false);

  useEffect(() => {
    if (!entry) {
      setCanDismiss(false);
      return;
    }
    setCanDismiss(false);
    const id = window.setTimeout(() => setCanDismiss(true), 420);
    return () => window.clearTimeout(id);
  }, [entry]);

  useEffect(() => {
    if (!entry) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && canDismiss) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [entry, canDismiss, onClose]);

  if (!entry || !isSpotlightRarity(entry.card.rarity)) return null;

  const { card, isNew, count } = entry;
  const rarity = card.rarity as SpotlightRarity;
  const theme = SPOTLIGHT_THEME[rarity];
  const rMeta = RARITY_LABELS[rarity];
  const seed = dexCardToSeed(card);

  const statRows: { label: string; value: number; color: string }[] = [
    { label: lang === "zh" ? "暖意 WARMTH" : "WARMTH", value: card.stats.warm, color: "#ef4444" },
    { label: lang === "zh" ? "整活 CHAOS" : "CHAOS", value: card.stats.chaos, color: "#ec4899" },
    { label: lang === "zh" ? "品位 TASTE" : "TASTE", value: card.stats.taste, color: "#22c55e" },
    { label: lang === "zh" ? "欧气 LUCK" : "LUCK", value: card.stats.luck, color: "#f5c542" },
  ];

  return (
    <div
      key={`spotlight-${card.id}-${count}`}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-3 sm:p-6 overflow-y-auto"
      style={{
        background:
          "radial-gradient(ellipse at 36% 48%, rgba(36, 26, 12, 0.9) 0%, rgba(5, 10, 8, 0.97) 72%)",
        backdropFilter: "blur(12px)",
      }}
      onClick={() => {
        if (canDismiss) onClose();
      }}
    >
      {/* Stage 1: Blinding Full-Screen Impact Flash + Horizontal Anamorphic Lens Flare */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-[120] spotlight-flash-burst"
        style={{ background: theme.flashBg }}
      />
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-1/2 -translate-y-1/2 h-[16px] sm:h-[26px] pointer-events-none z-[121] spotlight-lens-flare blur-[3px]"
        style={{ background: theme.flareBar }}
      />

      {/* Ambient Floating Golden / Prismatic Embers */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden z-[102]">
        {EMBER_SEEDS.map((e, idx) => (
          <span
            key={idx}
            className="spotlight-ember absolute rounded-full"
            style={
              {
                left: `${e.leftPct}%`,
                bottom: `${e.bottomPct}%`,
                width: `${e.sizePx}px`,
                height: `${e.sizePx}px`,
                backgroundColor: theme.emberColors[idx % theme.emberColors.length],
                boxShadow: `0 0 ${e.sizePx * 2.4}px ${theme.emberColors[idx % theme.emberColors.length]}`,
                "--ember-dur": `${e.dur.toFixed(2)}s`,
                "--ember-delay": `${e.delay.toFixed(2)}s`,
                "--drift-x": `${e.drift}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Stage 2: Main Two-Column Dramatic Close-Up Showcase (Left: Blazing Backlit 3D Card | Right: Stats & Quote Panel) */}
      <div
        className="relative z-[106] w-full max-w-5xl my-auto flex flex-col items-center gap-4 sm:gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-full grid grid-cols-1 md:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] items-center gap-4 sm:gap-6">
          {/* LEFT: HUGE BACKLIT 3D HERO CARD WITH FOCUSED RADIANCE */}
          <div className="relative flex items-center justify-center min-h-[380px] sm:min-h-[470px] spotlight-card-pop">
            {/* Soft Volumetric Spinning Sunburst Rays Directly Behind the Card (Blurred for Incandescent Radiance!) */}
            <div
              aria-hidden="true"
              className="absolute w-[440px] h-[440px] sm:w-[580px] sm:h-[580px] rounded-full pointer-events-none blur-[9px] opacity-95"
              style={{
                WebkitMaskImage:
                  "radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 34%, rgba(0,0,0,0.42) 58%, rgba(0,0,0,0) 76%)",
                maskImage:
                  "radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 34%, rgba(0,0,0,0.42) 58%, rgba(0,0,0,0) 76%)",
              }}
            >
              <div
                className="w-full h-full rounded-full animate-god-rays"
                style={{ background: theme.raysBg }}
              />
            </div>

            {/* White-Hot Pulsing Backlit Corona Hugging the Card */}
            <div
              aria-hidden="true"
              className="absolute w-[330px] h-[430px] sm:w-[395px] sm:h-[515px] rounded-full pointer-events-none blur-2xl spotlight-corona-pulse"
              style={{ background: theme.coronaBg }}
            />

            {/* Focused Card-Silhouette Inner Rim Glow */}
            <div
              aria-hidden="true"
              className="absolute w-[270px] h-[380px] sm:w-[305px] sm:h-[425px] rounded-2xl pointer-events-none blur-xl opacity-95 spotlight-corona-pulse"
              style={{ background: theme.coronaBg }}
            />

            {/* Soft Horizontal Anamorphic Glow Streak Behind Card */}
            <div
              aria-hidden="true"
              className="absolute w-[125%] h-[14px] pointer-events-none blur-[6px] opacity-95"
              style={{ background: theme.beamBar }}
            />

            {/* Live Interactive 3D Metallic/Holo Card Floating in Front of the Light! */}
            <div className="relative z-10 w-full max-w-[390px]">
              <FoilPack3D
                cardSeed={seed}
                lang={lang}
                mode="inspect"
                transparentStage
                height={465}
              />
            </div>
          </div>

          {/* RIGHT: DARK GLASSY SHOWCASE INFO PANEL (Matching 三国杀 Close-Up Layout) */}
          <div
            className={`relative z-10 rounded-2xl bg-[#091510]/88 border-2 ${theme.panelBorder} ${theme.panelGlow} p-4 sm:p-5 space-y-4 spotlight-panel-in`}
          >
            {/* Header Badges */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span
                  className={`font-arcade text-[11px] font-black px-2.5 py-1 border ${theme.badgeClass}`}
                >
                  {lang === "zh" ? rMeta.zh : rMeta.en}
                </span>
                <span className="font-arcade text-xs font-bold text-[#f2c14e]">
                  {card.cardNo}
                </span>
              </div>
              {isNew ? (
                <span className="font-arcade text-[11px] font-black px-2.5 py-0.5 rounded bg-[#143d28] border border-[#3ee07f] text-[#86efac]">
                  ★ {lang === "zh" ? "新入图鉴" : "NEW ENTRY"}
                </span>
              ) : (
                <span className="font-arcade text-[11px] font-bold px-2.5 py-0.5 rounded bg-[#15241c] border border-[#325b47] text-[#a7ccb9]">
                  {lang === "zh" ? `已拥有 ×${count}` : `OWNED ×${count}`}
                </span>
              )}
            </div>

            {/* Card Title & Tag */}
            <div className="border-b border-white/10 pb-3">
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[#f7f1e1]">
                  {lang === "zh" ? card.nameZh : card.nameEn}
                </h2>
                <span className="font-arcade text-xs font-bold text-[#3ee07f]">
                  {lang === "zh" ? card.tagZh : card.tagEn}
                </span>
              </div>
            </div>

            {/* Radar + 4 Glowing Stat Bars */}
            <div className="grid grid-cols-1 sm:grid-cols-[152px_1fr] items-center gap-3">
              <StatDiamondRadar
                stats={card.stats}
                lang={lang}
                fill={theme.radarFill}
                stroke={theme.radarStroke}
              />
              <div className="space-y-2.5">
                {statRows.map((s) => (
                  <div key={s.label}>
                    <div className="flex items-center justify-between text-[11px] font-arcade font-bold mb-1">
                      <span className="text-[#c8dcd1]">{s.label}</span>
                      <span className="text-[#f7f1e1]">{s.value * 12}</span>
                    </div>
                    <div className="h-2.5 rounded-sm bg-[#12261d] border border-white/15 overflow-hidden p-[1px]">
                      <div
                        className="h-full rounded-[1px]"
                        style={{
                          width: `${Math.round((s.value / 8) * 100)}%`,
                          background: s.color,
                          boxShadow: `0 0 10px ${s.color}`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quote Box */}
            <div className="rounded-lg bg-[#0d1f17]/90 border border-white/12 px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed text-[#ece4d2] font-medium">
              {lang === "zh" ? `「${card.quoteZh}」` : `"${card.quoteEn}"`}
            </div>

            {/* Rarity Power Diamonds (Like 三国杀 强力指数) */}
            <div className="flex items-center justify-between pt-1 border-t border-white/10">
              <span className="font-arcade text-[11px] font-bold text-[#9fc2b0]">
                {lang === "zh" ? "典藏稀有度" : "RARITY TIER"}
              </span>
              <div className="flex items-center gap-1.5">
                {[0, 1, 2, 3, 4].map((idx) => {
                  const filled = idx < theme.starsFilled;
                  return (
                    <span
                      key={idx}
                      className="inline-block w-3 h-3 rotate-45 border"
                      style={{
                        backgroundColor: filled ? theme.starColor : "rgba(255,255,255,0.08)",
                        borderColor: filled ? "#ffffff" : "rgba(255,255,255,0.22)",
                        boxShadow: filled ? `0 0 10px ${theme.starColor}` : "none",
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM CELEBRATION BANNER (Matching "恭喜获得 史诗武将") */}
        <div className="w-full max-w-2xl flex flex-col items-center gap-3 pt-1">
          <div className="w-full h-[2px]" style={{ background: theme.bannerLine }} />
          <div
            className={`font-arcade text-lg sm:text-2xl font-black tracking-[0.14em] text-center ${theme.bannerTextClass}`}
          >
            {lang === "zh" ? theme.bannerZh : theme.bannerEn}
          </div>
          <div className="flex items-center justify-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={onClose}
              className="px-btn px-btn-gold text-xs sm:text-sm px-6 py-2.5"
            >
              {remainingQueue > 0
                ? lang === "zh"
                  ? `下一张特写 (剩 ${remainingQueue} 张) ▸`
                  : `NEXT SPOTLIGHT (${remainingQueue} LEFT) ▸`
                : lang === "zh"
                  ? "✦ 收下继续 ✦"
                  : "✦ CONTINUE ✦"}
            </button>
            <a
              href={buildCardPngUrl(seed, lang)}
              download={`elfpack-${String(card.id).padStart(3, "0")}.png`}
              className="px-btn px-btn-dark text-xs px-4 py-2.5"
            >
              ↓ {lang === "zh" ? "保存高清卡图" : "SAVE HD PNG"}
            </a>
          </div>
          <div className="font-arcade text-[10px] text-[#8ab09d]">
            {lang === "zh"
              ? "可拖动左侧 3D 卡片鉴赏 · 点击空白处或按 ESC 返回"
              : "Drag 3D card to tilt · Tap backdrop or press ESC to continue"}
          </div>
        </div>
      </div>
    </div>
  );
}
