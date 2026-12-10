"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { FoilPack3D } from "@/components/FoilPack3D";
import { buildCardPngUrl } from "@/components/CardSharePanel";
import { dexCardToSeed, type DexCardDefinition } from "@/lib/cardDex";
import { RARITY_LABELS } from "@/lib/cards";
import {
  consumeSpareCard,
  readSentGifts,
  saveSentGiftReceipt,
  unlockCardInDex,
  type DexEntryRecord,
} from "@/lib/collection";
import { playLockedBump, playSnapUnlockFanfare } from "@/lib/sfx";
import type { Lang, Rarity } from "@/lib/types";

export function rarityBadgeStyle(rarity: Rarity): string {
  switch (rarity) {
    case "NAUGHTY":
      return "bg-gradient-to-r from-[#ff4d6d] via-[#f5c542] to-[#38bdf8] text-[#0b0f0d] border-[#070c09]";
    case "UR":
      return "bg-gradient-to-r from-[#f5c542] via-[#fff2a6] to-[#d99816] text-[#140e02] border-[#070c09]";
    case "SSR":
      return "bg-gradient-to-r from-[#f4a28c] to-[#d97254] text-[#140908] border-[#070c09]";
    case "SR":
      return "bg-gradient-to-r from-[#e2e8f0] to-[#94a3b8] text-[#0f172a] border-[#070c09]";
    default:
      return "bg-gradient-to-r from-[#d4935e] to-[#9c5a28] text-[#fff8f0] border-[#070c09]";
  }
}

export interface CardInspectorModalProps {
  card: DexCardDefinition;
  record: Pick<DexEntryRecord, "count" | "firstUnlockedAt"> | undefined;
  lang: Lang;
  openGiftOnEntry?: boolean;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  canNavigate?: boolean;
  onStoreChanged?: () => void;
  extraActions?: React.ReactNode;
}

export function CardInspectorModal({
  card,
  record,
  lang,
  openGiftOnEntry = false,
  onClose,
  onPrev,
  onNext,
  canNavigate = false,
  onStoreChanged,
  extraActions,
}: CardInspectorModalProps) {
  const seed = useMemo(() => dexCardToSeed(card), [card]);
  const pngUrl = buildCardPngUrl(seed, lang);
  const rMeta = RARITY_LABELS[card.rarity];

  const [showPngPreview, setShowPngPreview] = useState(false);
  const [giftPanelOpen, setGiftPanelOpen] = useState(openGiftOnEntry);
  const giftFormRef = useRef<HTMLFormElement>(null);
  const [senderName, setSenderName] = useState("");
  const [mintingGift, setMintingGift] = useState(false);
  const [giftError, setGiftError] = useState<string | null>(null);
  const [mintedGiftUrl, setMintedGiftUrl] = useState<string | null>(null);
  const [giftCopyState, setGiftCopyState] = useState<"idle" | "copied" | "manual">("idle");
  const activeCardIdRef = useRef(card.id);
  activeCardIdRef.current = card.id;

  // Reset preview & gift composer when navigating to another card, and load most recent sent gift for this card if any
  useEffect(() => {
    setShowPngPreview(false);
    setGiftPanelOpen(openGiftOnEntry);
    setGiftError(null);
    setGiftCopyState("idle");
    const recent = readSentGifts().find((r) => r.cardId === card.id);
    if (recent && typeof window !== "undefined") {
      setMintedGiftUrl(`${window.location.origin}/gift/${recent.giftToken}`);
    } else {
      setMintedGiftUrl(null);
    }
  }, [card.id, openGiftOnEntry]);

  useEffect(() => {
    if (!openGiftOnEntry || !giftPanelOpen) return;
    giftFormRef.current?.focus({ preventScroll: true });
    giftFormRef.current?.scrollIntoView({ block: "center" });
  }, [openGiftOnEntry, giftPanelOpen]);

  const spareCount = record ? Math.max(0, record.count - 1) : 0;

  const handleCreateGiftLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCardId = card.id;
    if (spareCount < 1 || mintingGift) return;
    // Reserve the spare copy synchronously in localStorage BEFORE minting so concurrent tabs cannot double-spend 1 spare.
    const reserved = consumeSpareCard(targetCardId);
    if (!reserved.ok) {
      onStoreChanged?.();
      playLockedBump();
      setGiftError(
        lang === "zh"
          ? "这张卡的可赠余卡已用完（至少需保留 1 张自留）。"
          : "No spare copies left to gift (you always keep at least ×1)."
      );
      return;
    }
    onStoreChanged?.();
    setMintingGift(true);
    setGiftError(null);
    try {
      const res = await fetch("/api/gifts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          cardId: targetCardId,
          senderName: senderName.trim() || undefined,
          lang,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.giftToken) {
        throw new Error(data.error || "gift_create_failed");
      }
      saveSentGiftReceipt({
        giftToken: data.giftToken,
        cardId: targetCardId,
        createdAt: new Date().toISOString(),
      });
      const url = `${window.location.origin}/gift/${data.giftToken}`;
      // Only update inspector UI / clipboard if user is still viewing the same card
      if (activeCardIdRef.current === targetCardId) {
        setMintedGiftUrl(url);
        setGiftPanelOpen(false);
        playSnapUnlockFanfare(false);
        try {
          await navigator.clipboard.writeText(url);
          if (activeCardIdRef.current === targetCardId) setGiftCopyState("copied");
        } catch {
          if (activeCardIdRef.current === targetCardId) setGiftCopyState("manual");
        }
      }
    } catch {
      // Roll back the reserved spare card if server minting failed
      unlockCardInDex(targetCardId, "solo");
      onStoreChanged?.();
      playLockedBump();
      if (activeCardIdRef.current === targetCardId) {
        setGiftError(
          lang === "zh"
            ? "生成赠卡链接失败，已退回余卡，请稍后重试。"
            : "Failed to mint gift link—spare restored, please try again."
        );
      }
    } finally {
      setMintingGift(false);
    }
  };

  const handleCopyGiftUrl = async () => {
    if (!mintedGiftUrl) return;
    try {
      await navigator.clipboard.writeText(mintedGiftUrl);
      setGiftCopyState("copied");
      setTimeout(() => setGiftCopyState("idle"), 2500);
    } catch {
      setGiftCopyState("manual");
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowLeft" && canNavigate && onPrev) onPrev();
      if (e.key === "ArrowRight" && canNavigate && onNext) onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onPrev, onNext, canNavigate]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl px-panel rounded-2xl p-4 sm:p-6 border-2 border-[#f2c14e]/60 my-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={lang === "zh" ? card.nameZh : card.nameEn}
      >
        <div className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-[#10241c] py-2 mb-4 border-b border-[#1e3a2d]">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={`font-arcade text-xs font-black px-2 py-0.5 border-2 ${rarityBadgeStyle(
                card.rarity
              )}`}
            >
              {lang === "zh" ? rMeta.zh : rMeta.en}
            </span>
            <span className="font-arcade text-xs font-bold text-[#f2c14e]">
              {card.cardNo}
            </span>
            {record && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-arcade text-[10px] text-[#86efac] bg-[#102b1f] border border-[#3ee07f]/40 px-2 py-0.5">
                  {lang === "zh" ? `拥有 ×${record.count}` : `OWNED ×${record.count}`}
                </span>
                {spareCount > 0 && (
                  <span className="font-arcade text-[10px] font-black text-[#0b0f0d] bg-[#f2c14e] px-2 py-0.5">
                    {lang === "zh" ? `🎁 多余 ${spareCount} 张可赠送` : `🎁 ${spareCount} SPARE TO GIFT`}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canNavigate && onPrev && onNext && (
              <>
                <button
                  type="button"
                  onClick={onPrev}
                  className="px-btn px-btn-dark text-xs px-2.5 py-1"
                >
                  ◂
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  className="px-btn px-btn-dark text-xs px-2.5 py-1"
                >
                  ▸
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === "zh" ? "关闭卡片详情" : "Close card details"}
              className="px-btn px-btn-red text-xs px-3 py-1"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-5 sm:gap-6 items-center">
          {/* Left: Large HD 360° 3D Holo Card or Static PNG */}
          <div>
            {showPngPreview ? (
              <div className="flex flex-col items-center justify-center bg-[#08120e] border-2 border-[#1e3a2d] rounded-xl p-4 h-[clamp(360px,56svh,560px)]">
                <img
                  src={pngUrl}
                  alt={card.nameEn}
                  className="max-h-[calc(100%-2rem)] w-auto rounded-lg border-2 border-[#070c09] shadow-[5px_5px_0_#070c09]"
                />
                <p className="font-arcade text-[11px] text-[#8fc4aa] mt-2.5">
                  {lang === "zh" ? "长按上方图片即可保存高清 PNG 到相册" : "Long-press image to save crisp PNG"}
                </p>
              </div>
            ) : (
              <FoilPack3D cardSeed={seed} lang={lang} mode="inspect" height="clamp(360px, 56svh, 560px)" />
            )}
          </div>

          {/* Right: Collector Details */}
          <div className="space-y-4 sm:space-y-5">
            <div>
              <div className="font-arcade text-xs font-bold text-[#3ee07f]">
                {lang === "zh" ? card.tagZh : card.tagEn}
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#f7f1e1] mt-1">
                {lang === "zh" ? card.nameZh : card.nameEn}
              </h2>
              <div className="font-arcade text-sm text-[#82a896] mt-0.5">
                {lang === "zh" ? card.nameEn : card.nameZh}
              </div>
            </div>

            <div className="bg-[#0d1f17] border-2 border-[#214032] rounded-lg p-4 text-sm sm:text-base text-[#e8f0eb] leading-relaxed">
              {lang === "zh" ? `「${card.quoteZh}」` : `"${card.quoteEn}"`}
            </div>

            {/* 4-Stat Pixel Bars */}
            <div className="grid grid-cols-2 gap-3.5">
              {(
                [
                  [lang === "zh" ? "暖意 WARMTH" : "WARMTH", card.stats.warm, "#d93829"],
                  [lang === "zh" ? "整活 CHAOS" : "CHAOS", card.stats.chaos, "#e84a7f"],
                  [lang === "zh" ? "品位 TASTE" : "TASTE", card.stats.taste, "#1e7f4b"],
                  [lang === "zh" ? "欧气 LUCK" : "LUCK", card.stats.luck, "#e3a824"],
                ] as const
              ).map(([lbl, val, col]) => (
                <div key={lbl} className="space-y-1.5">
                  <div className="flex justify-between font-arcade text-xs text-[#b8d4c5]">
                    <span>{lbl}</span>
                    <span className="text-[#f2c14e] font-black">{val * 12}</span>
                  </div>
                  <div className="grid grid-cols-8 gap-0.5 bg-[#08120e] border border-[#214032] p-0.5">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-2.5"
                        style={{ backgroundColor: i < val ? col : "#1b3328" }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {record && (
              <div className="font-arcade text-[10px] text-[#7ea390]">
                {lang === "zh" ? "首次解锁：" : "FIRST UNLOCKED: "}
                {new Date(record.firstUnlockedAt).toLocaleString()}
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              {extraActions}
              <a
                href={pngUrl}
                download={`elfpack-${String(card.id).padStart(3, "0")}-${lang}.png`}
                className="px-btn px-btn-gold text-xs px-4 py-2.5"
              >
                ⬇ {lang === "zh" ? "下载高清 PNG" : "DOWNLOAD PNG"}
              </a>
              <button
                type="button"
                onClick={() => setShowPngPreview((v) => !v)}
                className="px-btn px-btn-dark text-xs px-4 py-2.5"
              >
                {showPngPreview
                  ? lang === "zh"
                    ? "↺ 切回 3D 旋转"
                    : "↺ BACK TO 3D VIEW"
                  : lang === "zh"
                    ? "🖼 微信长按存图版"
                    : "🖼 STATIC PNG VIEW"}
              </button>
              <button
                type="button"
                disabled={spareCount < 1}
                aria-expanded={giftPanelOpen && spareCount > 0}
                onClick={() => {
                  setGiftPanelOpen((v) => !v);
                  setGiftError(null);
                }}
                title={
                  spareCount < 1
                    ? lang === "zh"
                      ? "需拥有 ≥ 2 张（重复卡）才可赠送，自己始终保留至少 1 张"
                      : "Pull a duplicate (x2+) to gift a spare copy while keeping x1"
                    : undefined
                }
                className={`px-btn text-xs px-4 py-2.5 ${
                  spareCount >= 1 ? "px-btn-red" : "px-btn-dark"
                }`}
              >
                🎁{" "}
                {spareCount >= 1
                  ? lang === "zh"
                    ? `赠送 1 张给好友（余 ${spareCount}）`
                    : `GIFT 1 SPARE (${spareCount})`
                  : lang === "zh"
                    ? "抽到重复卡即可赠送"
                    : "NEED ×2 TO GIFT"}
              </button>
            </div>

            {giftPanelOpen && spareCount >= 1 && (
              <form
                ref={giftFormRef}
                tabIndex={-1}
                onSubmit={handleCreateGiftLink}
                className="p-3.5 rounded-lg bg-[#091610] border-2 border-[#f2c14e]/60 space-y-2.5"
              >
                <div className="text-xs text-[#e0eee7] font-bold">
                  {lang === "zh"
                    ? "生成一次性好友赠卡链接（消耗 1 张重复卡，你仍保留图鉴，好友点开 3D 撕包直接入库）："
                    : "Mint a one-time gift link (uses 1 spare copy, you keep your Dex entry, friend rips a 3D pack to claim):"}
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    maxLength={24}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder={
                      lang === "zh" ? "署名（可选，如：你的昵称）" : "Your nickname (optional)"
                    }
                    className="flex-1 bg-[#0d1f17] border border-[#2c5543] rounded px-3 py-2 text-xs text-[#f7f1e1] placeholder:text-[#5c7f6e] focus:outline-none focus:border-[#f2c14e]"
                  />
                  <button
                    type="submit"
                    disabled={mintingGift}
                    className="px-btn px-btn-red text-xs px-4 py-2 shrink-0"
                  >
                    {mintingGift
                      ? lang === "zh"
                        ? "生成中..."
                        : "MINTING..."
                      : lang === "zh"
                        ? "✦ 确认赠出 1 张"
                        : "✦ MINT GIFT LINK"}
                  </button>
                </div>
                {giftError && <div className="text-xs text-[#fecdd3]">{giftError}</div>}
              </form>
            )}

            {mintedGiftUrl && (
              <div className="p-3 rounded-lg bg-[#102b1f] border border-[#3ee07f]/60 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-arcade text-[10px] font-black text-[#86efac]">
                    {lang === "zh"
                      ? "🎁 已生成一次性赠卡链接（发给好友 3D 拆包领取）"
                      : "🎁 ONE-TIME GIFT LINK READY (SEND TO YOUR FRIEND)"}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyGiftUrl}
                    className="font-arcade text-[10px] font-black px-2 py-1 bg-[#f2c14e] text-[#0b0f0d] cursor-pointer"
                  >
                    {giftCopyState === "copied"
                      ? lang === "zh"
                        ? "✓ 已复制"
                        : "✓ COPIED"
                      : lang === "zh"
                        ? "复制链接"
                        : "COPY"}
                  </button>
                </div>
                <div className="font-mono text-[11px] bg-[#08130e] border border-[#244a39] rounded px-2.5 py-1.5 text-[#ffe599] break-all select-all">
                  {mintedGiftUrl}
                </div>
                {giftCopyState === "manual" && (
                  <div className="text-[11px] text-[#ffe599]">
                    {lang === "zh"
                      ? "请手动选中上方链接复制发给好友。"
                      : "Please select and copy the gift link above manually."}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
