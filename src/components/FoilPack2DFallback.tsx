"use client";

import React, { useEffect, useRef, useState } from "react";
import type { CardSeed, Lang } from "@/lib/types";
import { RARITY_LABELS, resolveCardFromSeed } from "@/lib/cards";
import { buildCardPngUrl } from "@/components/CardSharePanel";
import { playCardFlipReveal, playSnapUnlockFanfare } from "@/lib/sfx";
import { getPackSkinById, type PackSkinId } from "@/lib/packSkins";

interface FoilPack2DFallbackProps {
  cardSeed: CardSeed;
  lang: Lang;
  mode?: "pack" | "inspect";
  multiCardSeeds?: CardSeed[];
  multiNewSlots?: Record<number, boolean>;
  autoTearTrigger?: number;
  revealAllTrigger?: number;
  onUnlocked?: () => void;
  onCardInspect?: () => void;
  onMultiStageReady?: () => void;
  onMultiCardFlip?: (slotIndex: number, seed: CardSeed, fromRevealAll: boolean) => void;
  onMultiCardInspect?: (seed: CardSeed) => void;
  onMultiAllFlipped?: () => void;
  showNewPackButton?: boolean;
  onRequestNewPack?: () => void;
  unlockBadgeText?: string | null;
  isNewUnlock?: boolean;
  unlockedAction?: React.ReactNode;
  packSkin?: PackSkinId;
  transparentStage?: boolean;
}

const ROMAN = ["I", "II", "III", "IV", "V"] as const;

export function FoilPack2DFallback({
  cardSeed,
  lang,
  mode = "pack",
  multiCardSeeds,
  multiNewSlots,
  autoTearTrigger = 0,
  revealAllTrigger = 0,
  onUnlocked,
  onCardInspect,
  onMultiStageReady,
  onMultiCardFlip,
  onMultiCardInspect,
  onMultiAllFlipped,
  showNewPackButton = false,
  onRequestNewPack,
  unlockBadgeText = null,
  isNewUnlock = false,
  unlockedAction,
  packSkin = "classic",
  transparentStage = false,
}: FoilPack2DFallbackProps) {
  const skinDef = getPackSkinById(packSkin);
  const isMulti = Boolean(multiCardSeeds && multiCardSeeds.length === 5 && mode === "pack");
  const isZh = lang === "zh";

  const [opened, setOpened] = useState(mode === "inspect");
  const [flippedSlots, setFlippedSlots] = useState<Record<number, boolean>>({});
  const openedRef = useRef(mode === "inspect");
  const unlockFiredRef = useRef(false);
  const allFiredRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const prevAutoTearRef = useRef(autoTearTrigger);
  const prevRevealAllRef = useRef(revealAllTrigger);

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  };

  // Reset cleanly whenever a new pack or 5-pack is dealt
  useEffect(() => {
    clearTimers();
    const initOpen = mode === "inspect";
    openedRef.current = initOpen;
    setOpened(initOpen);
    setFlippedSlots({});
    unlockFiredRef.current = false;
    allFiredRef.current = false;
    return () => clearTimers();
  }, [cardSeed, multiCardSeeds, mode]);

  const dexCard = resolveCardFromSeed(cardSeed);
  const rMeta = RARITY_LABELS[dexCard.rarity];
  const isHighRarity =
    dexCard.rarity === "SSR" || dexCard.rarity === "UR" || dexCard.rarity === "NAUGHTY";

  const handleOpenSingle = () => {
    if (openedRef.current) return;
    openedRef.current = true;
    setOpened(true);
    playSnapUnlockFanfare(isHighRarity);
    if (!unlockFiredRef.current) {
      unlockFiredRef.current = true;
      onUnlocked?.();
    }
  };

  const handleOpenMultiPack = () => {
    if (openedRef.current) return;
    openedRef.current = true;
    setOpened(true);
    playSnapUnlockFanfare(isHighRarity);
    onMultiStageReady?.();
  };

  const flipSlot = (idx: number, fromRevealAll: boolean) => {
    if (!multiCardSeeds || !multiCardSeeds[idx]) return;
    setFlippedSlots((prev) => {
      if (prev[idx]) return prev;
      const next = { ...prev, [idx]: true };
      const seed = multiCardSeeds[idx];
      playCardFlipReveal(seed.rarity);
      onMultiCardFlip?.(idx, seed, fromRevealAll);
      if (Object.keys(next).length === 5 && !allFiredRef.current) {
        allFiredRef.current = true;
        onMultiAllFlipped?.();
      }
      return next;
    });
  };

  const handleRevealAll = () => {
    if (!multiCardSeeds) return;
    let delay = 0;
    for (let i = 0; i < 5; i++) {
      if (flippedSlots[i]) continue;
      const idx = i;
      const id = window.setTimeout(() => flipSlot(idx, true), delay);
      timersRef.current.push(id);
      delay += 120;
    }
  };

  useEffect(() => {
    if (autoTearTrigger === prevAutoTearRef.current) return;
    prevAutoTearRef.current = autoTearTrigger;
    if (!openedRef.current) {
      if (isMulti) handleOpenMultiPack();
      else handleOpenSingle();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoTearTrigger]);

  useEffect(() => {
    if (revealAllTrigger === prevRevealAllRef.current) return;
    prevRevealAllRef.current = revealAllTrigger;
    if (openedRef.current && isMulti) {
      handleRevealAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealAllTrigger]);

  // Transparent spotlight inspect mode (used inside RareCardSpotlight)
  if (transparentStage) {
    return (
      <div className="flex items-center justify-center py-2">
        <div
          className={`dex-card-frame dex-frame-${dexCard.rarity} sgs-glow-${dexCard.rarity} relative w-[260px] sm:w-[300px]`}
        >
          <img
            src={buildCardPngUrl(cardSeed, lang)}
            alt={isZh ? dexCard.nameZh : dexCard.nameEn}
            className="w-full h-auto rounded-[11px] block"
          />
          <div className={`sgs-card-sheen sgs-sheen-${dexCard.rarity}`} />
        </div>
      </div>
    );
  }

  const flippedCount = Object.keys(flippedSlots).length;

  return (
    <div
      className="relative w-full rounded-xl border-2 border-[#1e3a2d] overflow-hidden p-4 sm:p-6 flex flex-col items-center justify-between gap-4"
      style={{
        minHeight: isMulti ? 440 : 460,
        background:
          "radial-gradient(ellipse at 50% 42%, rgba(36, 114, 78, 0.22) 0%, rgba(8, 18, 14, 0.86) 78%)",
      }}
    >
      {/* Top Status Strip */}
      <div className="w-full flex items-center justify-between gap-2 flex-wrap">
        <span className="font-arcade text-[10px] font-bold px-2.5 py-1 border border-[#f2c14e]/50 bg-[#08120e]/85 text-[#f2c14e]">
          {isZh ? "2D 兼容闪卡模式（无 WebGL 自动降级）" : "2D COMPAT MODE (NO-WEBGL FALLBACK)"}
        </span>
        {showNewPackButton && opened && (!isMulti || flippedCount === 5) && onRequestNewPack && (
          <button
            type="button"
            onClick={onRequestNewPack}
            className="font-arcade text-[10px] font-bold px-2.5 py-1 border border-[#2c5543] bg-[#10241c]/90 text-[#f2c14e] hover:border-[#f2c14e] cursor-pointer"
          >
            {isMulti ? (isZh ? "再撕五连" : "NEW 5×") : isZh ? "再撕一包" : "NEW PACK"}
          </button>
        )}
      </div>

      {/* Main Interactive Body */}
      {!opened ? (
        <div className="flex flex-col items-center gap-4 my-auto py-2">
          <button
            type="button"
            onClick={isMulti ? handleOpenMultiPack : handleOpenSingle}
            className={`group relative w-[210px] sm:w-[235px] aspect-[2/3] rounded-xl border-[3px] border-[#070c09] bg-gradient-to-b ${skinDef.fallbackGradient} shadow-[0_14px_34px_rgba(0,0,0,0.55)] p-4 flex flex-col items-center justify-between text-center cursor-pointer transition-transform hover:-translate-y-1.5`}
          >
            <div className="w-full border-b-2 border-dashed border-[#ffe28a] pb-2 font-arcade text-[10px] font-black tracking-widest text-[#ffe599]">
              {isMulti ? (isZh ? "⚡ 五连圣诞盲盒 · ×5" : "⚡ 5-CARD BOOSTER · ×5") : isZh ? "✦ 点击手撕拆包 ✦" : "✦ TAP TO TEAR PACK ✦"}
            </div>
            <div className="w-full flex-1 my-3 rounded border-[3px] border-[#f2c14e] bg-[#0d241b] flex flex-col items-center justify-center gap-2 px-2">
              <div className="font-arcade text-[10px] text-[#8fc4aa]">2026 HOLIDAY EDITION</div>
              <div className="text-2xl font-black tracking-wider text-[#f2c14e]">
                {isZh ? "精灵卡包" : "ELFPACK"}
              </div>
              <div className="text-3xl leading-none">🎄</div>
              <div className="font-arcade text-[10px] text-[#f7f1e1] bg-[#d93829] px-2 py-0.5 border border-[#f2c14e]">
                {isMulti ? (isZh ? "内含 5 张闪卡" : "5 HOLO CARDS") : isZh ? "内含 1 张闪卡" : "1 HOLO CARD"}
              </div>
            </div>
            <div className="font-arcade text-[10px] text-[#ffe599]/90">
              {isZh ? "圣诞精灵工坊 ★ ELFPACK" : "MERRY SHIPMAS ★ ELFPACK"}
            </div>
          </button>

          <button
            type="button"
            onClick={isMulti ? handleOpenMultiPack : handleOpenSingle}
            className="px-btn px-btn-gold text-xs sm:text-sm px-6 py-2.5"
          >
            {isMulti
              ? isZh
                ? "⚡ 撕开五连卡包 (×5)"
                : "⚡ TEAR 5-CARD PACK (×5)"
              : isZh
                ? "一键拆包 ▸"
                : "OPEN PACK ▸"}
          </button>
        </div>
      ) : isMulti && multiCardSeeds ? (
        <div className="w-full flex flex-col items-center gap-4 my-auto">
          <div className="w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {multiCardSeeds.map((seed, idx) => {
              const isFlipped = Boolean(flippedSlots[idx]);
              const slotCard = resolveCardFromSeed(seed);
              const showNew = isFlipped && Boolean(multiNewSlots?.[idx]);
              return (
                <div key={`${seed.cardId}-${idx}`} className="relative flex flex-col items-center">
                  {showNew && (
                    <div
                      className="absolute -top-2 -right-1 z-20 w-max whitespace-nowrap pointer-events-none"
                      style={{ transform: "rotate(6deg)" }}
                    >
                      <span className="inline-flex items-center gap-0.5 whitespace-nowrap px-2 py-0.5 font-arcade text-[10px] font-black tracking-[0.08em] text-[#fffdf7] bg-gradient-to-r from-[#e11d48] via-[#f97316] to-[#f5c542] border-2 border-[#070c09] shadow-[2px_2px_0_#070c09]">
                        ★ NEW
                      </span>
                    </div>
                  )}
                  {isFlipped ? (
                    <button
                      type="button"
                      onClick={() => onMultiCardInspect?.(seed)}
                      className={`dex-card-frame dex-frame-${slotCard.rarity} sgs-glow-${slotCard.rarity} relative w-full cursor-pointer`}
                    >
                      <img
                        src={buildCardPngUrl(seed, lang)}
                        alt={isZh ? slotCard.nameZh : slotCard.nameEn}
                        className="w-full h-auto rounded-[11px] block"
                      />
                      <div className={`sgs-card-sheen sgs-sheen-${slotCard.rarity}`} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => flipSlot(idx, false)}
                      className="w-full aspect-[5/7] rounded-xl border-[3px] border-[#f2c14e] bg-[#0d241b] hover:border-[#fff2a6] shadow-[0_8px_20px_rgba(0,0,0,0.45)] flex flex-col items-center justify-center gap-2 p-3 cursor-pointer transition-transform hover:-translate-y-1"
                    >
                      <span className="font-arcade text-[11px] font-black text-[#f2c14e]">
                        {isZh ? "精灵卡包" : "ELFPACK"}
                      </span>
                      <span className="w-14 h-14 rounded-full bg-[#d93829] border-2 border-[#f2c14e] flex items-center justify-center text-2xl">
                        🎄
                      </span>
                      <span className="font-arcade text-[10px] text-[#8fc4aa]">
                        {ROMAN[idx]} · {isZh ? "点击翻开" : "TAP FLIP"}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {flippedCount < 5 && (
            <button
              type="button"
              onClick={handleRevealAll}
              className="px-btn px-btn-gold text-xs sm:text-sm px-5 py-2"
            >
              ⚡ {isZh ? `一键全开 (剩 ${5 - flippedCount})` : `REVEAL ALL (${5 - flippedCount})`}
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 my-auto">
          {mode === "pack" && (isNewUnlock || unlockBadgeText) && (
            <div role="status" className="flex flex-col items-center gap-1 text-center">
              {isNewUnlock && (
                <div className="px-3 py-1 bg-[#0b1712]/92 border-2 border-[#f2c14e] font-arcade text-[11px] font-black text-[#fff5c8]">
                  {isZh
                    ? `★ 首次收录 · ${dexCard.nameZh}`
                    : `★ FIRST ENTRY · ${dexCard.nameEn}`}
                </div>
              )}
              {unlockBadgeText && (
                <div className="px-2.5 py-0.5 bg-[#123d28]/95 border border-[#3ee07f] font-arcade text-[10px] font-black text-[#86efac]">
                  {unlockBadgeText}
                </div>
              )}
            </div>
          )}

          {onCardInspect && mode === "pack" ? (
            <button
              type="button"
              onClick={onCardInspect}
              className={`dex-card-frame dex-frame-${dexCard.rarity} sgs-glow-${dexCard.rarity} relative w-[250px] sm:w-[290px] cursor-zoom-in`}
            >
              <img
                src={buildCardPngUrl(cardSeed, lang)}
                alt={isZh ? dexCard.nameZh : dexCard.nameEn}
                className="w-full h-auto rounded-[11px] block"
              />
              <div className={`sgs-card-sheen sgs-sheen-${dexCard.rarity}`} />
            </button>
          ) : (
            <div
              className={`dex-card-frame dex-frame-${dexCard.rarity} sgs-glow-${dexCard.rarity} relative w-[250px] sm:w-[290px]`}
            >
              <img
                src={buildCardPngUrl(cardSeed, lang)}
                alt={isZh ? dexCard.nameZh : dexCard.nameEn}
                className="w-full h-auto rounded-[11px] block"
              />
              <div className={`sgs-card-sheen sgs-sheen-${dexCard.rarity}`} />
            </div>
          )}
          {unlockedAction}
        </div>
      )}

      {/* Bottom Tip */}
      <div className="font-arcade text-[10px] text-[#8ab09d] text-center">
        {isMulti
          ? isZh
            ? "点击卡背逐张翻开 · 点击已翻卡查看大图"
            : "Tap card backs to flip · Tap revealed cards to inspect"
          : isZh
            ? "当前浏览器未开启 WebGL，已启用高清 2D 闪卡兼容模式，所有抽卡与图鉴功能完整可用"
            : "WebGL unavailable — full 2D HD holo card mode active"}
      </div>
    </div>
  );
}
