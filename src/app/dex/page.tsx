"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";
import { CardInspectorModal, rarityBadgeStyle } from "@/components/CardInspectorModal";
import { DexPosterModal } from "@/components/DexPosterModal";
import { drawComposedSceneToCanvas } from "@/components/pixelArt";
import { useLang } from "@/components/LangContext";
import { CARD_DEX, type DexCardDefinition } from "@/lib/cardDex";
import { getBespokeCardArtUrl } from "@/lib/cardArt";
import { RARITY_LABELS } from "@/lib/cards";
import { readSavedHolidayMbtiProfile } from "@/lib/dexPoster";
import type { HolidayMbtiProfile } from "@/lib/holidayMbti";
import {
  clearDexStore,
  DEX_UPDATED_EVENT,
  encodeDexSaveCode,
  getDexRankTitle,
  getTotalSpareCount,
  importDexSaveCode,
  readDexStore,
  type DexStoreMap,
} from "@/lib/collection";
import { playDexSelectBlip, playLockedBump, playSnapUnlockFanfare } from "@/lib/sfx";
import type { Rarity } from "@/lib/types";

function SpriteThumbCanvas({ card }: { card: DexCardDefinition }) {
  const artUrl = getBespokeCardArtUrl(card.id);
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (artUrl) return;
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    drawComposedSceneToCanvas(ctx, card.visual, 0, 0, c.width, c.height);
  }, [card, artUrl]);

  if (artUrl) {
    return (
      <img
        src={artUrl}
        alt={card.nameEn}
        loading="lazy"
        className="w-full aspect-[4/3] object-cover block border border-[#070c09]"
        style={{ imageRendering: "pixelated" }}
      />
    );
  }

  return (
    <canvas
      ref={ref}
      width={160}
      height={120}
      className="w-full aspect-[4/3] block border border-[#070c09]"
      style={{ imageRendering: "pixelated" }}
    />
  );
}

function rarityInnerBgClass(rarity: Rarity): string {
  switch (rarity) {
    case "NAUGHTY":
      return "bg-gradient-to-b from-[#23102b] via-[#1c0f22] to-[#120a18]";
    case "UR":
      return "bg-gradient-to-b from-[#291f08] via-[#1d1607] to-[#130f05]";
    case "SSR":
      return "bg-gradient-to-b from-[#2b1514] via-[#1e1010] to-[#140a0a]";
    case "SR":
      return "bg-gradient-to-b from-[#1a222b] via-[#131921] to-[#0d1218]";
    default:
      return "bg-gradient-to-b from-[#221710] via-[#19110c] to-[#120c08]";
  }
}

type DexSortMode = "rarity_desc" | "id_asc" | "count_desc";

const RARITY_SORT_RANK: Record<Rarity, number> = {
  NAUGHTY: 0,
  UR: 1,
  SSR: 2,
  SR: 3,
  N: 4,
};

function sortDexCards(
  cards: DexCardDefinition[],
  store: DexStoreMap,
  sortMode: DexSortMode
): DexCardDefinition[] {
  return [...cards].sort((a, b) => {
    if (sortMode === "id_asc") return a.id - b.id;

    const recA = store[String(a.id)];
    const recB = store[String(b.id)];
    const ownedA = Boolean(recA);
    const ownedB = Boolean(recB);

    // Always place unlocked cards first; locked "?" cards stay strictly in ID order so rarity NEVER leaks!
    if (ownedA !== ownedB) return ownedA ? -1 : 1;
    if (!ownedA && !ownedB) return a.id - b.id;

    if (sortMode === "count_desc") {
      const diffCount = (recB?.count ?? 0) - (recA?.count ?? 0);
      if (diffCount !== 0) return diffCount;
    }

    const diffRarity = RARITY_SORT_RANK[a.rarity] - RARITY_SORT_RANK[b.rarity];
    if (diffRarity !== 0) return diffRarity;
    return a.id - b.id;
  });
}

export default function DexPage() {
  const { lang } = useLang();
  const [store, setStore] = useState<DexStoreMap>({});
  const [filter, setFilter] = useState<"all" | "unlocked" | "spares" | "locked">("all");
  const [rarityFilter, setRarityFilter] = useState<"ALL" | Rarity>("ALL");
  const [sortMode, setSortMode] = useState<DexSortMode>("rarity_desc");
  const [selection, setSelection] = useState<{ card: DexCardDefinition; openGift?: boolean } | null>(null);
  const selectedCard = selection?.card;
  const [lockedToast, setLockedToast] = useState<string | null>(null);
  const [bumpedId, setBumpedId] = useState<number | null>(null);
  const [importInput, setImportInput] = useState("");
  const [showSaveTools, setShowSaveTools] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "manual">("idle");
  const [saveFeedback, setSaveFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(
    null
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [mbtiProfile, setMbtiProfile] = useState<HolidayMbtiProfile | null>(null);

  useEffect(() => {
    const sync = () => setStore(readDexStore());
    const initialStore = readDexStore();
    setStore(initialStore);
    setMbtiProfile(readSavedHolidayMbtiProfile());
    const params = new URLSearchParams(window.location.search);
    const cardId = Number(params.get("card"));
    const record = initialStore[String(cardId)];
    if (record) {
      const card = CARD_DEX.find((entry) => entry.id === cardId);
      if (card) setSelection({ card, openGift: params.get("gift") === "1" && record.count > 1 });
    }
    window.addEventListener(DEX_UPDATED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(DEX_UPDATED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const unlockedCount = Object.keys(store).length;
  const totalSpares = useMemo(() => getTotalSpareCount(store), [store]);
  const spareCardTypesCount = useMemo(
    () => Object.values(store).filter((r) => r.count >= 2).length,
    [store]
  );
  const pct = Math.round((unlockedCount / 100) * 100);
  const rank = getDexRankTitle(unlockedCount);
  const currentSaveCode = useMemo(() => encodeDexSaveCode(store), [store]);

  const handleCopySaveCode = async () => {
    setSaveFeedback(null);
    try {
      await navigator.clipboard.writeText(currentSaveCode);
      setCopyStatus("copied");
      setTimeout(() => setCopyStatus("idle"), 2400);
    } catch {
      setCopyStatus("manual");
    }
  };

  const handleImportSaveCode = (e: React.FormEvent) => {
    e.preventDefault();
    const res = importDexSaveCode(importInput);
    if (!res.ok) {
      playLockedBump();
      setSaveFeedback({
        kind: "err",
        text:
          res.error === "bad_checksum"
            ? lang === "zh"
              ? "存档码校验未通过，请检查是否漏字或输错。"
              : "Save code checksum mismatch—please double-check the code."
            : lang === "zh"
              ? "存档码格式无效（应以 ELFPACK1- 开头）。"
              : "Invalid save code format (must start with ELFPACK1-).",
      });
      return;
    }
    playSnapUnlockFanfare(res.totalUnlocked >= 100);
    setStore(readDexStore());
    setImportInput("");
    setSaveFeedback({
      kind: "ok",
      text:
        lang === "zh"
          ? `★ 存档导入成功！包含 ${res.importedCount} 张解锁图鉴（本次新解锁 ${res.added} 张），当前 ${res.totalUnlocked}/100（注：存档码仅同步解锁状态，不含多余重复余卡）。`
          : `★ Save imported! ${res.importedCount} unlocked entries (${res.added} new), Dex now ${res.totalUnlocked}/100 (unlocks only; spare duplicates stay local).`,
    });
  };

  const handleResetDex = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    clearDexStore();
    setStore({});
    setSelection(null);
    setConfirmReset(false);
    setSaveFeedback({
      kind: "ok",
      text: lang === "zh" ? "已清空本地图鉴进度（0/100）。" : "Local Dex progress cleared (0/100).",
    });
  };

  const unlockedList = useMemo(
    () =>
      sortDexCards(
        CARD_DEX.filter((c) => Boolean(store[String(c.id)])),
        store,
        sortMode
      ),
    [store, sortMode]
  );

  // Rarity filter ONLY applies inside unlocked/spares view so locked cards never leak their rarity!
  const visibleCards = useMemo(() => {
    const filtered = CARD_DEX.filter((card) => {
      const rec = store[String(card.id)];
      const owned = Boolean(rec);
      if (filter === "unlocked") {
        if (!owned) return false;
        if (rarityFilter !== "ALL" && card.rarity !== rarityFilter) return false;
        return true;
      }
      if (filter === "spares") {
        if (!rec || rec.count < 2) return false;
        if (rarityFilter !== "ALL" && card.rarity !== rarityFilter) return false;
        return true;
      }
      if (filter === "locked") return !owned;
      return true;
    });
    return sortDexCards(filtered, store, sortMode);
  }, [store, filter, rarityFilter, sortMode]);

  const handleSlotClick = (card: DexCardDefinition, owned: boolean) => {
    if (!owned) {
      playLockedBump();
      setBumpedId(card.id);
      setTimeout(() => setBumpedId((cur) => (cur === card.id ? null : cur)), 320);
      const no = `#${String(card.id).padStart(3, "0")}`;
      setLockedToast(
        lang === "zh"
          ? `${no} 未知圣诞精灵 — 去撕卡包解锁它的真面目吧！`
          : `${no} Unknown Holiday Elf — rip packs to unlock this card!`
      );
      return;
    }
    playDexSelectBlip();
    setSelection({ card });
  };

  const navigateUnlocked = (dir: -1 | 1) => {
    if (!selectedCard || unlockedList.length <= 1) return;
    const idx = unlockedList.findIndex((c) => c.id === selectedCard.id);
    if (idx === -1) return;
    const next = unlockedList[(idx + dir + unlockedList.length) % unlockedList.length];
    playDexSelectBlip();
    setSelection({ card: next });
  };

  return (
    <SiteShell>
      <div className="space-y-6">
        {/* Vault Header & Collection Progress */}
        <div className="px-panel rounded-xl p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="font-arcade text-xs tracking-[0.14em] text-[#f2c14e]">
                SERIES 2026 · 100-CARD COLLECTOR VAULT
              </div>
              <h1 className="text-2xl sm:text-3xl text-[#f7f1e1] mt-1 px-heading">
                {lang === "zh" ? "精灵卡包 · 百卡收藏图鉴" : "ElfPack · 100-Card Holiday Dex"}
              </h1>
              <p className="sm:hidden text-xs text-[#9ec0af] mt-1">
                {lang === "zh"
                  ? "撕包自动入库，重复卡可赠送好友。"
                  : "Rip packs to unlock. Gift your duplicates."}
              </p>
              <p className="hidden sm:block text-sm text-[#9ec0af] mt-1">
                {lang === "zh"
                  ? "未解锁卡片隐藏一切等级与信息，仅显示神秘「？」；拆开卡包自动入库，抽到重复卡（×2 及以上）可点开赠送给好友 3D 拆包领取！"
                  : "Locked cards stay mystery '?' slots with hidden rarity. Rip packs to unlock cards, inspect in 360° 3D, and gift duplicate spares (×2+) to friends!"}
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap shrink-0">
              <button
                type="button"
                onClick={() => {
                  playDexSelectBlip();
                  setPosterOpen(true);
                }}
                className="px-btn px-btn-dark text-xs px-3.5 py-2.5 sm:py-3"
              >
                🖼 {lang === "zh" ? "战绩海报" : "SHARE POSTER"}
              </button>
              <Link href="/" className="px-btn px-btn-gold text-xs px-4 py-2.5 sm:py-3">
                ✦ {lang === "zh" ? "去撕包冲图鉴" : "RIP PACKS NOW"}
              </Link>
            </div>
          </div>

          {/* Pixel Collection Progress Meter */}
          <div className="mt-5 pt-4 border-t border-[#1e3a2d] space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5">
                <span className="font-arcade text-xl sm:text-2xl font-black text-[#f2c14e] px-title-glow">
                  {unlockedCount} <span className="text-[#7da390]">/ 100</span>
                </span>
                <span className="font-arcade text-xs font-bold px-2 py-0.5 border border-[#3ee07f]/50 bg-[#102b1f] text-[#86efac]">
                  {lang === "zh" ? rank.zh : rank.en}
                </span>
                {mbtiProfile && (
                  <Link
                    href="/quiz"
                    className="font-arcade text-xs font-bold px-2 py-0.5 border border-[#f2c14e]/60 bg-[#261d0b] text-[#ffe599] hover:border-[#fff0a5] transition-colors"
                  >
                    ✦ {mbtiProfile.code} · {lang === "zh" ? mbtiProfile.nameZh : mbtiProfile.nameEn}
                  </Link>
                )}
                {totalSpares > 0 && (
                  <span className="font-arcade text-xs font-black px-2 py-0.5 border border-[#f2c14e]/70 bg-[#2a220c] text-[#ffe599]">
                    {lang === "zh" ? `🎁 可赠余卡 ${totalSpares} 张` : `🎁 ${totalSpares} SPARES`}
                  </span>
                )}
              </div>
              <span className="font-arcade text-xs font-bold text-[#9ec0af]">{pct}% COMPLETE</span>
            </div>
            <div className="h-3.5 bg-[#07100c] border-2 border-[#214032] p-0.5">
              <div
                className="h-full bg-gradient-to-r from-[#1e7f4b] via-[#3ee07f] to-[#f2c14e] transition-all duration-500"
                style={{ width: `${Math.max(unlockedCount > 0 ? 2 : 0, pct)}%` }}
              />
            </div>

            {/* Cross-Device Save Code Bar (0-login): always open on desktop, collapsible on mobile */}
            <button
              type="button"
              onClick={() => setShowSaveTools((v) => !v)}
              aria-expanded={showSaveTools}
              className="sm:hidden w-full mt-2 pt-3 border-t border-[#162d22] flex items-center justify-between font-arcade text-xs font-bold text-[#8fb6a3]"
            >
              <span>💾 {lang === "zh" ? "存档码 · 跨设备同步" : "SAVE CODE · SYNC DEVICES"}</span>
              <span className={`transition-transform ${showSaveTools ? "rotate-180" : ""}`}>▾</span>
            </button>
            <div
              className={`${showSaveTools ? "block" : "hidden"} sm:block pt-3 mt-2 sm:border-t border-[#162d22] space-y-2.5`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <span className="font-arcade text-xs font-bold text-[#8fb6a3]">
                    {lang === "zh" ? "存档码" : "SAVE CODE"}
                  </span>
                  <code className="font-mono text-xs px-2 py-1.5 rounded bg-[#08130e] border border-[#254b3a] text-[#ffe599] select-all">
                    {currentSaveCode}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopySaveCode}
                    className="px-btn px-btn-dark text-xs px-3 py-1.5"
                  >
                    {copyStatus === "copied"
                      ? lang === "zh"
                        ? "✓ 已复制"
                        : "✓ COPIED"
                      : lang === "zh"
                        ? "📋 复制存档码"
                        : "📋 COPY"}
                  </button>
                </div>

                <form onSubmit={handleImportSaveCode} className="flex flex-1 items-center gap-2 min-w-0">
                  <input
                    type="text"
                    value={importInput}
                    onChange={(e) => setImportInput(e.target.value)}
                    placeholder={
                      lang === "zh"
                        ? "粘贴存档码导入（如 ELFPACK1-...）"
                        : "Paste save code to import (ELFPACK1-...)"
                    }
                    className="flex-1 min-w-0 bg-[#08130e] border-2 border-[#2c5543] rounded px-3 py-1.5 text-xs font-mono text-[#f7f1e1] placeholder:text-[#5c7f6e] focus:outline-none focus:border-[#f2c14e]"
                  />
                  <button type="submit" className="px-btn px-btn-gold text-xs px-3.5 py-1.5 shrink-0">
                    📥 {lang === "zh" ? "导入" : "IMPORT"}
                  </button>
                  {unlockedCount > 0 && (
                    <button
                      type="button"
                      onClick={handleResetDex}
                      className={`font-arcade text-xs font-bold px-2.5 py-2 border shrink-0 cursor-pointer ${
                        confirmReset
                          ? "border-[#e84a7f] bg-[#36101e] text-[#ffd1e1]"
                          : "border-[#214032] bg-[#0b1812] text-[#789d8b] hover:text-[#ffb6cf] hover:border-[#6e2d43]"
                      }`}
                    >
                      {confirmReset
                        ? lang === "zh"
                          ? "确认清空"
                          : "CONFIRM"
                        : lang === "zh"
                          ? "重置"
                          : "RESET"}
                    </button>
                  )}
                </form>
              </div>

              {copyStatus === "manual" && (
                <div className="text-xs text-[#ffe599]">
                  {lang === "zh"
                    ? "浏览器禁止自动写入剪贴板，请直接选中上方黄色存档码复制。"
                    : "Clipboard blocked by browser—please select and copy the yellow save code above."}
                </div>
              )}

              {saveFeedback && (
                <div
                  className={`px-3 py-2 rounded text-xs font-bold border ${
                    saveFeedback.kind === "ok"
                      ? "bg-[#102b1f] border-[#3ee07f]/60 text-[#a7f3d0]"
                      : "bg-[#31111d] border-[#e84a7f]/60 text-[#fecdd3]"
                  }`}
                >
                  {saveFeedback.text}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Filter & Sort Bar (Rarity filter/sort ONLY applies to unlocked cards so locked rarities remain 100% secret!) */}
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: "all", en: `ALL (100)`, zh: `全部 (100)` },
                  { id: "unlocked", en: `UNLOCKED (${unlockedCount})`, zh: `已解锁 (${unlockedCount})` },
                  {
                    id: "spares",
                    en: `🎁 GIFTABLE (${spareCardTypesCount})`,
                    zh: `🎁 可赠送 (${spareCardTypesCount})`,
                  },
                  { id: "locked", en: `LOCKED (${100 - unlockedCount})`, zh: `未解锁 (${100 - unlockedCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFilter(tab.id);
                    if (tab.id !== "unlocked" && tab.id !== "spares") setRarityFilter("ALL");
                  }}
                  className={`px-btn text-xs px-3 py-1.5 ${
                    filter === tab.id ? "px-btn-gold" : "px-btn-dark"
                  }`}
                >
                  {lang === "zh" ? tab.zh : tab.en}
                </button>
              ))}
            </div>

            {filter !== "locked" && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-arcade text-xs font-bold text-[#789d8b] mr-0.5">
                  {lang === "zh" ? "排序" : "SORT"}
                </span>
                {(
                  [
                    { id: "rarity_desc", zh: "★ 稀有度", en: "★ RARITY" },
                    { id: "id_asc", zh: "# 编号", en: "# ID" },
                    { id: "count_desc", zh: "× 数量", en: "× COUNT" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSortMode(opt.id)}
                    className={`font-arcade text-xs font-bold px-2.5 py-1 border cursor-pointer ${
                      sortMode === opt.id
                        ? "border-[#f2c14e] bg-[#1e4232] text-[#f2c14e]"
                        : "border-[#214032] bg-[#0e1e17] text-[#9ec0af] hover:border-[#4b856b]"
                    }`}
                  >
                    {lang === "zh" ? opt.zh : opt.en}
                  </button>
                ))}
              </div>
            )}
          </div>

          {(filter === "unlocked" || filter === "spares") && unlockedCount > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              <span className="font-arcade text-xs font-bold text-[#789d8b] mr-1">
                {lang === "zh" ? "等级" : "TIER"}
              </span>
              {(["ALL", "NAUGHTY", "UR", "SSR", "SR", "N"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRarityFilter(r)}
                  className={`font-arcade text-xs font-bold px-2 py-1 border cursor-pointer ${
                    rarityFilter === r
                      ? "border-[#f2c14e] bg-[#1e4232] text-[#f2c14e]"
                      : "border-[#214032] bg-[#0e1e17] text-[#9ec0af] hover:border-[#4b856b]"
                  }`}
                >
                  {r === "ALL" ? (lang === "zh" ? "全等级" : "ALL") : lang === "zh" ? RARITY_LABELS[r].zh : r}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Locked Toast Hint */}
        {lockedToast && (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg border border-[#f2c14e]/50 bg-[#1a291f] text-xs font-arcade text-[#ffe599]">
            <span>🔒 {lockedToast}</span>
            <button
              type="button"
              onClick={() => setLockedToast(null)}
              className="text-[#8fc4aa] hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* 100-Card Responsive Album Grid */}
        {visibleCards.length === 0 ? (
          <div className="px-panel rounded-xl p-10 text-center space-y-3">
            <div className="text-3xl">📦</div>
            <p className="text-sm text-[#a6c4b5]">
              {lang === "zh"
                ? "这个分类下还没有解锁卡片，先去撕一包圣诞卡包吧！"
                : "No unlocked cards in this filter yet — go rip a holiday pack!"}
            </p>
            <Link href="/" className="px-btn px-btn-red text-xs px-5 py-2.5">
              ✦ {lang === "zh" ? "马上撕一包" : "RIP YOUR FIRST PACK"}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {visibleCards.map((card) => {
              const rec = store[String(card.id)];
              const owned = Boolean(rec);
              const numLabel = `#${String(card.id).padStart(3, "0")}`;

              if (!owned) {
                // STRICT MYSTERY SLOT: identically styled "?" card — zero hint about rarity, name, or color!
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => handleSlotClick(card, false)}
                    className={`group relative rounded-xl border-2 border-[#1f392d] bg-[#0a1611] hover:border-[#376350] p-2.5 flex flex-col justify-between gap-2 text-left transition-transform cursor-pointer ${
                      bumpedId === card.id ? "scale-95 border-[#f2c14e]" : "hover:-translate-y-0.5"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-arcade text-xs font-bold text-[#8cada0]">{numLabel}</span>
                      <span className="font-arcade text-[9px] text-[#3f5e4f]">???</span>
                    </div>

                    <div className="px-card-back w-full aspect-[4/3] flex flex-col items-center justify-center rounded">
                      <span className="font-arcade text-4xl font-black text-[#2f5a46] group-hover:text-[#f2c14e]/70 transition-colors select-none drop-shadow-[0_2px_0_#050a07]">
                        ?
                      </span>
                    </div>

                    <div className="font-arcade text-xs text-center text-[#8cada0] tracking-wider py-0.5">
                      {lang === "zh" ? "未解锁" : "LOCKED"}
                    </div>
                  </button>
                );
              }

              const rMeta = RARITY_LABELS[card.rarity];
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleSlotClick(card, true)}
                  className={`group relative dex-card-frame dex-frame-${card.rarity} text-left cursor-pointer`}
                >
                  <div
                    className={`rounded-[11px] p-2.5 h-full flex flex-col justify-between gap-2 ${rarityInnerBgClass(
                      card.rarity
                    )}`}
                  >
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span className="font-arcade text-[10px] font-bold text-[#d8cfc0]">{numLabel}</span>
                      <span
                        className={`font-arcade text-[9px] font-black px-1.5 py-0.5 border leading-none ${rarityBadgeStyle(
                          card.rarity
                        )}`}
                      >
                        {lang === "zh" ? rMeta.zh : rMeta.en}
                      </span>
                    </div>

                    <SpriteThumbCanvas card={card} />

                    <div className="mt-1 flex items-center justify-between gap-1 w-full">
                      <div className="text-xs font-black text-[#f7f1e1] truncate">
                        {lang === "zh" ? card.nameZh : card.nameEn}
                      </div>
                      {rec.count > 1 && (
                        <span
                          title={
                            lang === "zh"
                              ? `多余 ${rec.count - 1} 张可点开赠送好友`
                              : `${rec.count - 1} spare(s) ready to gift`
                          }
                          className="font-arcade text-[10px] font-black px-1.5 py-0.5 rounded bg-[#f2c14e] text-[#0b0f0d] border border-[#070c09] shrink-0 leading-none"
                        >
                          ×{rec.count}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3D Unlocked Card Inspector Modal */}
      {selectedCard && (
        <CardInspectorModal
          card={selectedCard}
          record={store[String(selectedCard.id)]}
          lang={lang}
          openGiftOnEntry={Boolean(selection?.openGift)}
          onClose={() => setSelection(null)}
          onPrev={() => navigateUnlocked(-1)}
          onNext={() => navigateUnlocked(1)}
          canNavigate={unlockedList.length > 1}
          onStoreChanged={() => setStore(readDexStore())}
        />
      )}
      {posterOpen && (
        <DexPosterModal
          store={store}
          lang={lang}
          mbtiProfile={mbtiProfile}
          onClose={() => setPosterOpen(false)}
        />
      )}
    </SiteShell>
  );
}
