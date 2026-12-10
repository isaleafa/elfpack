"use client";

import React, { useCallback, useEffect, useState } from "react";
import { SiteShell } from "@/components/SiteShell";
import { FoilPack3D } from "@/components/FoilPack3D";
import { MultiPackFiveDraw } from "@/components/MultiPackFiveDraw";
import { buildCardPngUrl } from "@/components/CardSharePanel";
import { CardInspectorModal } from "@/components/CardInspectorModal";
import { PackSkinSelector, usePackSkinState } from "@/components/PackSkinSelector";
import {
  isSpotlightRarity,
  RareCardSpotlight,
  type RareSpotlightEntry,
} from "@/components/RareCardSpotlight";
import { useLang } from "@/components/LangContext";
import { dexCardToSeed, getDexCardById, pullDexCard, type DexCardDefinition } from "@/lib/cardDex";
import { readDexStore, unlockCardInDex, type DexEntryRecord } from "@/lib/collection";
import { trackSingleDraw } from "@/lib/analyticsClient";
import { playDexSelectBlip } from "@/lib/sfx";
import type { CardSeed } from "@/lib/types";

const STAGE_HEIGHT = "clamp(280px, calc(100svh - var(--pack-stage-space)), 540px)";

function cryptoEntropy(): string {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}-${performance.now()}`;
}

export default function HomePage() {
  const { lang } = useLang();
  const { store: dexStore, packSkin, selectSkin } = usePackSkinState();

  const [drawMode, setDrawMode] = useState<"single" | "five">("single");
  // Wait for client mount before picking a true CSPRNG 1..100 card so we never briefly flash card #001
  const [packSeed, setPackSeed] = useState<CardSeed | null>(null);
  const [singleSpotlight, setSingleSpotlight] = useState<RareSpotlightEntry | null>(null);
  const [dexNotice, setDexNotice] = useState<ReturnType<typeof unlockCardInDex> | null>(null);
  const [inspectState, setInspectState] = useState<{ card: DexCardDefinition; openGift: boolean } | null>(null);
  const [inspectedRecord, setInspectedRecord] = useState<DexEntryRecord | undefined>(undefined);

  const rollFreshPack = useCallback(() => {
    const store = readDexStore();
    const ownedIds = new Set(Object.keys(store).map(Number));
    const card = pullDexCard(null, cryptoEntropy(), ownedIds);
    setPackSeed(dexCardToSeed(card));
    setDexNotice(null);
    setSingleSpotlight(null);
    setInspectState(null);
    setInspectedRecord(undefined);
  }, []);

  useEffect(() => {
    rollFreshPack();
  }, [rollFreshPack]);

  const handleUnlocked = () => {
    if (dexNotice || !packSeed) return;
    const res = unlockCardInDex(packSeed.cardId, "solo");
    setDexNotice(res);
    trackSingleDraw(packSeed.cardId, packSeed.rarity);
    if (isSpotlightRarity(packSeed.rarity)) {
      const card = getDexCardById(packSeed.cardId);
      setSingleSpotlight({ card, isNew: res.isNew, count: res.count });
    }
  };

  let unlockBadgeText: string | null = null;
  if (dexNotice) {
    if (!dexNotice.persisted) {
      unlockBadgeText = lang === "zh" ? "图鉴保存失败，可下载卡图" : "Dex save failed. You can still download the card.";
    } else if (dexNotice.isNew) {
      unlockBadgeText = lang === "zh" ? `图鉴 ${dexNotice.totalUnlocked}/100` : `Dex ${dexNotice.totalUnlocked}/100`;
    } else {
      unlockBadgeText = lang === "zh" ? `重复卡 · 持有 ×${dexNotice.count}` : `Duplicate · Owned ×${dexNotice.count}`;
    }
  }
  const canGift = Boolean(dexNotice?.persisted && dexNotice.count > 1);

  const handleOpenInspector = (openGift: boolean) => {
    if (!packSeed) return;
    playDexSelectBlip();
    const card = getDexCardById(packSeed.cardId);
    const rec = readDexStore()[String(packSeed.cardId)];
    setInspectedRecord(rec);
    setInspectState({ card, openGift: openGift && Boolean(rec && rec.count > 1) });
  };

  const handleInspectorStoreChanged = () => {
    if (!inspectState) return;
    const store = readDexStore();
    const updated = store[String(inspectState.card.id)];
    setInspectedRecord(updated);
    if (updated) {
      setDexNotice((prev) =>
        prev
          ? {
              ...prev,
              count: updated.count,
              totalUnlocked: Object.keys(store).length,
            }
          : prev
      );
    }
  };

  return (
    <SiteShell wide={drawMode === "five"}>
      {drawMode === "single" && (
        <RareCardSpotlight
          entry={singleSpotlight}
          lang={lang}
          onClose={() => setSingleSpotlight(null)}
        />
      )}
      <section className={`mx-auto space-y-2.5 [--pack-stage-space:270px] md:[--pack-stage-space:235px] ${drawMode === "five" ? "max-w-[1280px]" : "max-w-3xl"}`}>
        <div className="flex flex-col items-center text-center gap-1.5 sm:gap-2">
          <h1 className="text-2xl sm:text-4xl leading-snug text-[#f7f1e1] px-heading">
            {drawMode === "five"
              ? lang === "zh"
                ? "五连翻牌 · 圣诞盲盒招募"
                : "5-Card Holiday Reveal Stage"
              : lang === "zh"
                ? "手撕 3D 圣诞精灵卡包"
                : "Hand-Tear 3D Holiday Foil Pack"}
          </h1>

          {/* Crisp 1x / 5x Arcade Switcher */}
          <div className="inline-grid max-w-full grid-cols-2 items-stretch gap-2 p-1 rounded-xl border-2 border-[#204032] bg-[#0a1611]">
            <button
              type="button"
              onClick={() => setDrawMode("single")}
              aria-pressed={drawMode === "single"}
              className={`px-btn text-sm sm:text-base px-2 sm:px-4 py-1.5 ${
                drawMode === "single" ? "px-btn-gold" : "px-btn-dark"
              }`}
            >
              ✦ {lang === "zh" ? "单包手撕 (×1)" : "HAND-TEAR (×1)"}
            </button>
            <button
              type="button"
              onClick={() => setDrawMode("five")}
              aria-pressed={drawMode === "five"}
              className={`px-btn text-sm sm:text-base px-2 sm:px-4 py-1.5 ${
                drawMode === "five" ? "px-btn-red" : "px-btn-dark"
              }`}
            >
              ⚡ {lang === "zh" ? "五连翻牌 (×5)" : "5-CARD DRAW (×5)"}
            </button>
          </div>
        </div>

        {/* Stage Content */}
        {drawMode === "five" ? (
          <MultiPackFiveDraw lang={lang} packSkin={packSkin} />
        ) : (
          <>
            <div>
              {packSeed ? (
                <FoilPack3D
                  cardSeed={packSeed}
                  lang={lang}
                  packSkin={packSkin}
                  height={STAGE_HEIGHT}
                  onUnlocked={handleUnlocked}
                  onCardInspect={() => handleOpenInspector(false)}
                  unlockBadgeText={unlockBadgeText}
                  isNewUnlock={Boolean(dexNotice?.persisted && dexNotice.isNew)}
                  unlockedAction={dexNotice && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenInspector(false)}
                        className="px-btn px-btn-dark text-xs px-3 sm:px-3.5 py-2 whitespace-nowrap"
                      >
                        🔍 {lang === "zh" ? "查看大图" : "INSPECT"}
                      </button>
                      {canGift && (
                        <button
                          type="button"
                          onClick={() => handleOpenInspector(true)}
                          className="px-btn px-btn-gold text-xs px-3 sm:px-3.5 py-2 whitespace-nowrap"
                        >
                          🎁 {lang === "zh" ? "赠给好友" : "GIFT COPY"}
                        </button>
                      )}
                    </div>
                  )}
                  showNewPackButton
                  onRequestNewPack={rollFreshPack}
                />
              ) : (
                <div
                  className="w-full rounded-xl border-2 border-[#1e3a2d] bg-[#0b1812] flex items-center justify-center font-ui-pixel text-xs text-[#f2c14e]"
                  style={{ height: STAGE_HEIGHT }}
                >
                  {lang === "zh" ? "✦ 正在封装 3D 圣诞卡包... ✦" : "✦ SEALING 3D FOIL PACK... ✦"}
                </div>
              )}
            </div>

            {dexNotice && packSeed && (
              <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1">
                <button
                  type="button"
                  onClick={rollFreshPack}
                  className="px-btn px-btn-gold text-xs sm:text-sm px-6 py-2.5"
                >
                  ✦ {lang === "zh" ? "再撕一包" : "RIP ANOTHER PACK"}
                </button>
                {isSpotlightRarity(packSeed.rarity) && (
                  <button
                    type="button"
                    onClick={() =>
                      setSingleSpotlight({
                        card: getDexCardById(packSeed.cardId),
                        isNew: dexNotice.isNew,
                        count: dexNotice.count,
                      })
                    }
                    className="px-btn px-btn-red text-xs px-4 py-2.5"
                  >
                    ✦ {lang === "zh" ? "重播稀有特写" : "REPLAY SPOTLIGHT"}
                  </button>
                )}
                <a
                  href={buildCardPngUrl(packSeed, lang)}
                  download={`elfpack-${String(packSeed.cardId).padStart(3, "0")}.png`}
                  className="px-btn px-btn-dark text-xs px-4 py-2.5"
                >
                  ↓ {lang === "zh" ? "保存高清卡图" : "SAVE HD PNG"}
                </a>
              </div>
            )}
          </>
        )}

        <PackSkinSelector
          lang={lang}
          store={dexStore}
          selectedSkin={packSkin}
          onSelectSkin={selectSkin}
        />
      </section>
      {drawMode === "single" && inspectState && (
        <CardInspectorModal
          card={inspectState.card}
          record={inspectedRecord}
          lang={lang}
          openGiftOnEntry={inspectState.openGift}
          onClose={() => setInspectState(null)}
          onStoreChanged={handleInspectorStoreChanged}
        />
      )}
    </SiteShell>
  );
}
