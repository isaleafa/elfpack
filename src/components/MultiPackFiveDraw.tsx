"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { FoilPack3D } from "@/components/FoilPack3D";
import { CardInspectorModal, rarityBadgeStyle } from "@/components/CardInspectorModal";
import {
  isSpotlightRarity,
  RareCardSpotlight,
  type RareSpotlightEntry,
} from "@/components/RareCardSpotlight";
import { dexCardToSeed, getDexCardById, pullDexCard, type DexCardDefinition } from "@/lib/cardDex";
import { RARITY_LABELS } from "@/lib/cards";
import { readDexStore, unlockCardInDex, type DexEntryRecord } from "@/lib/collection";
import { trackFiveDraw } from "@/lib/analyticsClient";
import { playDexSelectBlip } from "@/lib/sfx";
import type { PackSkinId } from "@/lib/packSkins";
import type { CardSeed, Lang, Rarity } from "@/lib/types";

interface FlippedSlotMeta {
  card: DexCardDefinition;
  isNew: boolean;
  count: number;
  persisted: boolean;
}

type AutoStopMode = "ur_plus" | "ssr_plus" | "new_card" | "manual";

const ROMAN = ["I", "II", "III", "IV", "V"] as const;

const RARITY_RANK: Record<Rarity, number> = {
  NAUGHTY: 5,
  UR: 4,
  SSR: 3,
  SR: 2,
  N: 1,
};

const STOP_MODE_OPTIONS: { value: AutoStopMode; zh: string; en: string }[] = [
  { value: "ur_plus", zh: "出 UR/彩虹停", en: "STOP ON UR+" },
  { value: "ssr_plus", zh: "出 SSR+ 停", en: "STOP ON SSR+" },
  { value: "new_card", zh: "出新卡停", en: "STOP ON NEW" },
  { value: "manual", zh: "手动才停", en: "NON-STOP" },
];

function cryptoEntropy(): string {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}-${performance.now()}`;
}

function doesRoundMeetStopRule(metas: FlippedSlotMeta[], mode: AutoStopMode): boolean {
  if (mode === "manual") return false;
  if (mode === "ur_plus") {
    return metas.some((m) => m.card.rarity === "UR" || m.card.rarity === "NAUGHTY");
  }
  if (mode === "ssr_plus") {
    return metas.some(
      (m) => m.card.rarity === "SSR" || m.card.rarity === "UR" || m.card.rarity === "NAUGHTY"
    );
  }
  return metas.some((m) => m.isNew);
}

export function MultiPackFiveDraw({ lang, packSkin = "classic" }: { lang: Lang; packSkin?: PackSkinId }) {
  const isZh = lang === "zh";
  const [fiveSeeds, setFiveSeeds] = useState<CardSeed[]>([]);
  const [stageReady, setStageReady] = useState(false);
  const [flippedMap, setFlippedMap] = useState<Record<number, FlippedSlotMeta>>({});
  const [spotlightQueue, setSpotlightQueue] = useState<RareSpotlightEntry[]>([]);
  const [inspectCard, setInspectCard] = useState<DexCardDefinition | null>(null);
  const [inspectRecord, setInspectRecord] = useState<DexEntryRecord | undefined>(undefined);

  // Auto-Rip Loop state
  const [autoRunning, setAutoRunning] = useState(false);
  const [autoStopMode, setAutoStopMode] = useState<AutoStopMode>("ur_plus");
  const [autoRounds, setAutoRounds] = useState(0);
  const [autoNewTotal, setAutoNewTotal] = useState(0);
  const [autoNotice, setAutoNotice] = useState<string | null>(null);
  const [autoTearTrigger, setAutoTearTrigger] = useState(0);
  const [revealAllTrigger, setRevealAllTrigger] = useState(0);

  const flippedSetRef = useRef<Set<number>>(new Set());
  const roundMetasRef = useRef<FlippedSlotMeta[]>([]);
  const pendingRevealAllRaresRef = useRef<RareSpotlightEntry[]>([]);
  const spotlightTimersRef = useRef<number[]>([]);
  const autoTimersRef = useRef<number[]>([]);
  const trackedFiveRoundRef = useRef(false);

  const autoRunningRef = useRef(autoRunning);
  autoRunningRef.current = autoRunning;
  const autoStopModeRef = useRef(autoStopMode);
  autoStopModeRef.current = autoStopMode;
  const autoRoundsRef = useRef(autoRounds);
  autoRoundsRef.current = autoRounds;

  const clearSpotlightTimers = useCallback(() => {
    for (const id of spotlightTimersRef.current) window.clearTimeout(id);
    spotlightTimersRef.current = [];
  }, []);

  const clearAutoTimers = useCallback(() => {
    for (const id of autoTimersRef.current) window.clearTimeout(id);
    autoTimersRef.current = [];
  }, []);

  const stopAutoRip = useCallback(
    (notice: string | null = null) => {
      clearAutoTimers();
      autoRunningRef.current = false;
      setAutoRunning(false);
      if (notice !== null) setAutoNotice(notice);
    },
    [clearAutoTimers]
  );

  const rollFreshFive = useCallback(
    (opts?: { keepAuto?: boolean; triggerTear?: boolean }) => {
      clearSpotlightTimers();
      if (!opts?.keepAuto) {
        clearAutoTimers();
        autoRunningRef.current = false;
        setAutoRunning(false);
        setAutoNotice(null);
      }
      const ownedSnapshot = new Set(Object.keys(readDexStore()).map(Number));
      const seeds: CardSeed[] = [];
      for (let i = 0; i < 5; i++) {
        const card = pullDexCard(null, `${cryptoEntropy()}-slot-${i}`, ownedSnapshot);
        ownedSnapshot.add(card.id);
        seeds.push(dexCardToSeed(card));
      }
      flippedSetRef.current = new Set();
      roundMetasRef.current = [];
      pendingRevealAllRaresRef.current = [];
      trackedFiveRoundRef.current = false;
      setFiveSeeds(seeds);
      setStageReady(false);
      setFlippedMap({});
      setSpotlightQueue([]);
      setInspectCard(null);
      setInspectRecord(undefined);
      if (opts?.triggerTear) {
        setAutoTearTrigger((n) => n + 1);
      }
    },
    [clearSpotlightTimers, clearAutoTimers]
  );

  useEffect(() => {
    rollFreshFive();
    return () => {
      clearSpotlightTimers();
      clearAutoTimers();
    };
  }, [rollFreshFive, clearSpotlightTimers, clearAutoTimers]);

  // Safety guard: pause auto-rip when user switches browser tabs so it never burns CPU or inflates stats in background
  useEffect(() => {
    const onVisChange = () => {
      if (document.hidden && autoRunningRef.current) {
        stopAutoRip(
          isZh ? "切走标签页，已自动暂停连开" : "Tab hidden — auto-rip paused"
        );
      }
    };
    document.addEventListener("visibilitychange", onVisChange);
    return () => document.removeEventListener("visibilitychange", onVisChange);
  }, [isZh, stopAutoRip]);

  const peakSeed = useMemo<CardSeed | null>(() => {
    if (fiveSeeds.length === 0) return null;
    return fiveSeeds.reduce(
      (best, s) => (RARITY_RANK[s.rarity] > RARITY_RANK[best.rarity] ? s : best),
      fiveSeeds[0]
    );
  }, [fiveSeeds]);

  const handleMultiCardFlip = useCallback(
    (slotIndex: number, seed: CardSeed, fromRevealAll: boolean) => {
      if (flippedSetRef.current.has(slotIndex)) return;
      flippedSetRef.current.add(slotIndex);

      const card = getDexCardById(seed.cardId);
      const res = unlockCardInDex(card.id, "solo");
      const meta: FlippedSlotMeta = { card, isNew: res.isNew, count: res.count, persisted: res.persisted };
      roundMetasRef.current.push(meta);
      if (autoRunningRef.current && res.persisted && res.isNew) {
        setAutoNewTotal((n) => n + 1);
      }

      setFlippedMap((prev) => ({
        ...prev,
        [slotIndex]: meta,
      }));

      // Trigger dramatic close-up spotlight on SSR / UR / 0.1% Rainbow
      if (isSpotlightRarity(card.rarity)) {
        if (fromRevealAll || autoRunningRef.current) {
          pendingRevealAllRaresRef.current.push(meta);
        } else {
          const id = window.setTimeout(() => {
            setSpotlightQueue((prev) => [...prev, meta]);
          }, 220);
          spotlightTimersRef.current.push(id);
        }
      }
    },
    []
  );

  const handleMultiAllFlipped = useCallback(() => {
    const roundMetas = [...roundMetasRef.current];
    const collectedRares = [...pendingRevealAllRaresRef.current].sort(
      (a, b) => RARITY_RANK[b.card.rarity] - RARITY_RANK[a.card.rarity]
    );
    pendingRevealAllRaresRef.current = [];

    if (autoRunningRef.current) {
      const nextRoundCount = autoRoundsRef.current + 1;
      autoRoundsRef.current = nextRoundCount;
      setAutoRounds(nextRoundCount);

      const stopMode = autoStopModeRef.current;
      const shouldStop = doesRoundMeetStopRule(roundMetas, stopMode);

      if (shouldStop) {
        const hitLabel =
          stopMode === "ur_plus"
            ? isZh
              ? "UR / 0.1% 彩虹隐藏"
              : "UR / RAINBOW SECRET"
            : stopMode === "ssr_plus"
              ? isZh
                ? "SSR+ 稀有卡"
                : "SSR+ RARE"
              : isZh
                ? "未解锁新卡"
                : "NEW DEX CARD";

        stopAutoRip(
          isZh
            ? `★ 第 ${nextRoundCount} 轮命中「${hitLabel}」，已自动急停！`
            : `★ Hit ${hitLabel} on Round #${nextRoundCount} — Auto-rip stopped!`
        );

        // Pop spotlight for any rare cards in the winning stop round!
        const spotlightTargets =
          stopMode === "ur_plus"
            ? collectedRares.filter((m) => m.card.rarity === "UR" || m.card.rarity === "NAUGHTY")
            : collectedRares;
        if (spotlightTargets.length > 0) {
          const id = window.setTimeout(() => {
            setSpotlightQueue((prev) => [...prev, ...spotlightTargets]);
          }, 240);
          spotlightTimersRef.current.push(id);
        }
        return;
      }

      // Otherwise keep auto-ripping after a crisp 1.15s beat so player can scan the 5 cards & NEW badges
      const nextTimer = window.setTimeout(() => {
        if (!autoRunningRef.current) return;
        rollFreshFive({ keepAuto: true, triggerTear: true });
      }, 1150);
      autoTimersRef.current.push(nextTimer);
      return;
    }

    // Normal manual "Reveal All": show spotlight for any SSR / UR / Rainbow cards
    if (collectedRares.length === 0) return;
    const id = window.setTimeout(() => {
      setSpotlightQueue((prev) => [...prev, ...collectedRares]);
    }, 260);
    spotlightTimersRef.current.push(id);
  }, [isZh, rollFreshFive, stopAutoRip]);

  const handleToggleAutoRip = useCallback(() => {
    if (autoRunningRef.current) {
      stopAutoRip(
        isZh
          ? `已手动停止连开（共完成 ${autoRoundsRef.current} 轮）`
          : `Auto-rip stopped (${autoRoundsRef.current} rounds completed)`
      );
      return;
    }

    clearAutoTimers();
    autoRunningRef.current = true;
    autoRoundsRef.current = 0;
    setAutoRunning(true);
    setAutoRounds(0);
    setAutoNewTotal(0);
    setAutoNotice(null);
    setSpotlightQueue([]);
    setInspectCard(null);
    setInspectRecord(undefined);

    const flippedNow = flippedSetRef.current.size;
    if (!stageReady) {
      // Untorn pack -> start tearing immediately!
      setAutoTearTrigger((n) => n + 1);
    } else if (flippedNow < 5) {
      // Pack already torn & cards face down -> flip remaining cards immediately!
      setRevealAllTrigger((n) => n + 1);
    } else {
      // Round already finished -> roll a fresh 5-pack & tear immediately!
      rollFreshFive({ keepAuto: true, triggerTear: true });
    }
  }, [clearAutoTimers, isZh, rollFreshFive, stageReady, stopAutoRip]);

  const handleDismissSpotlight = useCallback(() => {
    setSpotlightQueue((prev) => prev.slice(1));
  }, []);

  const openCardInspector = useCallback(
    (card: DexCardDefinition) => {
      if (autoRunningRef.current) {
        stopAutoRip(isZh ? "查看单卡详情，已自动暂停连开" : "Paused auto-rip to inspect card");
      }
      playDexSelectBlip();
      setInspectRecord(readDexStore()[String(card.id)]);
      setInspectCard(card);
    },
    [isZh, stopAutoRip]
  );

  const handleMultiCardInspect = useCallback(
    (seed: CardSeed) => {
      openCardInspector(getDexCardById(seed.cardId));
    },
    [openCardInspector]
  );

  const handleInspectStoreChanged = useCallback(() => {
    if (!inspectCard) return;
    const updated = readDexStore()[String(inspectCard.id)];
    setInspectRecord(updated);
    if (!updated) return;
    setFlippedMap((prev) => {
      let changed = false;
      const next: Record<number, FlippedSlotMeta> = {};
      for (const [k, meta] of Object.entries(prev)) {
        if (meta.card.id === inspectCard.id && meta.count !== updated.count) {
          next[Number(k)] = { ...meta, count: updated.count };
          changed = true;
        } else {
          next[Number(k)] = meta;
        }
      }
      return changed ? next : prev;
    });
  }, [inspectCard]);

  const flippedCount = Object.keys(flippedMap).length;
  const allFlipped = flippedCount === 5;
  const activeSpotlight = spotlightQueue[0] ?? null;

  const multiNewSlots = useMemo<Record<number, boolean>>(() => {
    const out: Record<number, boolean> = {};
    for (const [k, meta] of Object.entries(flippedMap)) {
      if (meta.persisted && meta.isNew) out[Number(k)] = true;
    }
    return out;
  }, [flippedMap]);

  const roundStats = useMemo(() => {
    let newCount = 0;
    let bestRarity: Rarity = "N";
    for (const meta of Object.values(flippedMap)) {
      if (meta.persisted && meta.isNew) newCount += 1;
      if (RARITY_RANK[meta.card.rarity] > RARITY_RANK[bestRarity]) {
        bestRarity = meta.card.rarity;
      }
    }
    return { newCount, bestRarity };
  }, [flippedMap]);

  return (
    <>
      <div className="space-y-2.5">
        {/* Compact Auto-Rip Control Bar */}
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleToggleAutoRip}
            className={`px-btn text-[11px] sm:text-xs px-3.5 py-1.5 ${
              autoRunning ? "px-btn-red" : "px-btn-green"
            }`}
          >
            {autoRunning ? (
              <>
                <span className="w-2 h-2 rounded-full bg-[#fff5c8] animate-led" />
                <span>
                  {isZh ? `⏹ 停止连开 (第 ${autoRounds + 1} 轮)` : `⏹ STOP AUTO (#${autoRounds + 1})`}
                </span>
              </>
            ) : (
              <span>🔁 {isZh ? "自动连开" : "AUTO-RIP"}</span>
            )}
          </button>

          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-[#224234] bg-[#0a1611]/90 flex-wrap justify-center">
            {STOP_MODE_OPTIONS.map((opt) => {
              const active = autoStopMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setAutoStopMode(opt.value)}
                  className={`font-arcade text-[10px] font-bold px-2 py-1 rounded transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1a3d2d] text-[#f2c14e] border border-[#f2c14e]/60"
                      : "text-[#8eb5a2] hover:text-[#f7f1e1] border border-transparent"
                  }`}
                >
                  {isZh ? opt.zh : opt.en}
                </button>
              );
            })}
          </div>

          {autoRunning && (
            <span className="font-arcade text-[10px] font-bold px-2.5 py-1 rounded border border-[#3ee07f]/45 bg-[#0e261b] text-[#86efac]">
              {isZh
                ? `已完成 ${autoRounds} 轮 · 新入库 +${autoNewTotal}`
                : `${autoRounds} ROUNDS · NEW +${autoNewTotal}`}
            </span>
          )}
        </div>

        {autoNotice && !autoRunning && (
          <div className="flex justify-center">
            <div className="font-arcade text-[11px] font-bold px-3.5 py-1 rounded border border-[#f2c14e]/60 bg-[#17281e]/95 text-[#ffe599] text-center">
              {autoNotice}
            </div>
          </div>
        )}

        {/* Unified Continuous 3D WebGL Stage: Same 3D Foil Pack -> 5 Real 3D Cards Glide Out & Fan -> Big Crisp 5-Card Flip! */}
        {peakSeed && fiveSeeds.length === 5 ? (
          <FoilPack3D
            cardSeed={peakSeed}
            packSkin={packSkin}
            multiCardSeeds={fiveSeeds}
            multiNewSlots={multiNewSlots}
            autoTearTrigger={autoTearTrigger}
            revealAllTrigger={revealAllTrigger}
            autoPlayFast={autoRunning}
            lang={lang}
            height="clamp(360px, calc(100vh - 320px), 510px)"
            showNewPackButton
            onRequestNewPack={() => rollFreshFive()}
            onMultiStageReady={() => {
              setStageReady(true);
              if (!trackedFiveRoundRef.current && fiveSeeds.length === 5) {
                trackedFiveRoundRef.current = true;
                trackFiveDraw(fiveSeeds);
              }
              if (autoRunningRef.current) {
                const id = window.setTimeout(() => {
                  if (autoRunningRef.current) {
                    setRevealAllTrigger((n) => n + 1);
                  }
                }, 180);
                autoTimersRef.current.push(id);
              }
            }}
            onMultiCardFlip={handleMultiCardFlip}
            onMultiAllFlipped={handleMultiAllFlipped}
            onMultiCardInspect={handleMultiCardInspect}
          />
        ) : (
          <div
            className="w-full rounded-xl border-2 border-[#1e3a2d] bg-[#0b1812]/80 flex items-center justify-center font-arcade text-xs text-[#f2c14e]"
            style={{ height: "clamp(360px, calc(100vh - 320px), 510px)" }}
          >
            {isZh ? "✦ 正在封装 3D 圣诞卡包... ✦" : "✦ SEALING 3D FOIL PACK... ✦"}
          </div>
        )}

        {/* Compact 5-Slot Status Strip (shows NEW / ×N & lets you inspect any flipped card cleanly) */}
        {stageReady && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 sm:gap-2">
              {[0, 1, 2, 3, 4].map((idx) => {
                const meta = flippedMap[idx];
                if (!meta) {
                  return (
                    <div
                      key={idx}
                      className="rounded-lg border border-[#1f3b2e] bg-[#0a1611]/85 px-2 py-2 text-center font-arcade text-[10px] text-[#6d9481]"
                    >
                      {ROMAN[idx]} · ?
                    </div>
                  );
                }
                const rMeta = RARITY_LABELS[meta.card.rarity];
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => openCardInspector(meta.card)}
                    className="rounded-lg border border-[#2c5543] hover:border-[#f2c14e] bg-[#0d1f17]/92 px-2.5 py-1.5 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`font-arcade text-[8.5px] font-black px-1 py-0.5 border leading-none ${rarityBadgeStyle(
                          meta.card.rarity
                        )}`}
                      >
                        {isZh ? rMeta.zh : rMeta.en}
                      </span>
                      {!meta.persisted ? (
                        <span className="font-arcade text-[10px] text-[#ffb6cf]">
                          {isZh ? "未保存" : "UNSAVED"}
                        </span>
                      ) : meta.isNew ? (
                        <span className="font-ui-pixel text-[11px] text-[#f5c542]">
                          {isZh ? "首次收录" : "FIRST ENTRY"}
                        </span>
                      ) : meta.count > 1 ? (
                        <span className="font-ui-pixel text-[11px] text-[#9ec0af]">
                          {isZh ? "持有" : "OWNED"} ×{meta.count}
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[11px] font-bold text-[#f7f1e1] truncate mt-1">
                      {isZh ? meta.card.nameZh : meta.card.nameEn}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bottom Action Bar (shown when all 5 flipped and not auto-looping) */}
            {allFlipped && !autoRunning && (
              <div className="flex items-center justify-center gap-2.5 flex-wrap">
                <span className="font-arcade text-[11px] px-2.5 py-1.5 rounded bg-[#10291e]/90 border border-[#3ee07f]/50 text-[#86efac] font-bold">
                  {isZh
                    ? `本轮新入库 +${roundStats.newCount}`
                    : `NEW +${roundStats.newCount}`}
                </span>
                <button
                  type="button"
                  onClick={() => rollFreshFive()}
                  className="px-btn px-btn-gold text-xs sm:text-sm px-5 py-2"
                >
                  ⚡ {isZh ? "再撕一包五连 (×5)" : "TEAR ANOTHER 5× PACK"}
                </button>
                <Link href="/dex" className="px-btn px-btn-dark text-xs px-4 py-2">
                  📖 {isZh ? "查看图鉴" : "OPEN DEX"}
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Dramatic Close-Up Backlit Spotlight Modal on SSR / UR / 0.1% Rainbow */}
      <RareCardSpotlight
        entry={activeSpotlight}
        lang={lang}
        remainingQueue={Math.max(0, spotlightQueue.length - 1)}
        onClose={handleDismissSpotlight}
      />

      {/* Full In-Place 360° Card Details & Gift Modal when clicking any flipped card */}
      {inspectCard && (
        <CardInspectorModal
          card={inspectCard}
          record={inspectRecord}
          lang={lang}
          onClose={() => setInspectCard(null)}
          onStoreChanged={handleInspectStoreChanged}
          extraActions={
            isSpotlightRarity(inspectCard.rarity) ? (
              <button
                type="button"
                onClick={() => {
                  const target = inspectCard;
                  const meta = Object.values(flippedMap).find((m) => m.card.id === target.id);
                  setInspectCard(null);
                  setSpotlightQueue([
                    { card: target, isNew: meta?.isNew ?? false, count: meta?.count ?? 1 },
                  ]);
                }}
                className="px-btn px-btn-red text-xs px-4 py-2.5"
              >
                ✦ {isZh ? "重播稀有特写" : "REPLAY SPOTLIGHT"}
              </button>
            ) : undefined
          }
        />
      )}
    </>
  );
}
