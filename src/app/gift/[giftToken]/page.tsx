"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";
import { FoilPack3D } from "@/components/FoilPack3D";
import { CardSharePanel } from "@/components/CardSharePanel";
import { useLang } from "@/components/LangContext";
import { readDexStore, unlockCardInDex } from "@/lib/collection";
import type { CardSeed, Lang } from "@/lib/types";

type Stage = "loading" | "ready_to_claim" | "unwrapping" | "already_claimed" | "expired" | "invalid";

const CLAIMER_KEY_STORAGE = "elfpack_claimer_v1";

function getOrCreateClaimerKey(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const existing = window.localStorage.getItem(CLAIMER_KEY_STORAGE);
    if (existing && existing.length >= 16) return existing;
    const bytes = new Uint8Array(16);
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    const created = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    window.localStorage.setItem(CLAIMER_KEY_STORAGE, created);
    return created;
  } catch {
    return null;
  }
}

export default function GiftClaimPage() {
  const params = useParams<{ giftToken: string }>();
  const giftToken = params?.giftToken ?? "";
  const { lang, setLang } = useLang();

  const [stage, setStage] = useState<Stage>("loading");
  const [senderName, setSenderName] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [cardSeed, setCardSeed] = useState<CardSeed | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [dexNotice, setDexNotice] = useState<{
    isNew: boolean;
    count: number;
    totalUnlocked: number;
    persisted: boolean;
  } | null>(null);

  useEffect(() => {
    if (!giftToken) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/gifts/${encodeURIComponent(giftToken)}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          if (active) setStage("invalid");
          return;
        }
        const data: {
          valid: boolean;
          status?: "pending" | "claimed" | "expired";
          senderName?: string | null;
          lang?: Lang;
        } = await res.json();
        if (!active) return;
        if (!data.valid) {
          setStage("invalid");
          return;
        }
        if (data.lang === "en" || data.lang === "zh") setLang(data.lang);
        setSenderName(data.senderName ?? null);

        // If this browser already claimed this exact gift and refreshed, restore it cleanly!
        try {
          const savedRaw = window.localStorage.getItem(`elfpack_claimed_gift_${giftToken}`);
          if (savedRaw) {
            const savedSeed = JSON.parse(savedRaw) as CardSeed;
            setCardSeed(savedSeed);
            setUnlocked(true);
            setStage("unwrapping");
            return;
          }
        } catch {
          // ignore storage access issues
        }

        if (data.status === "claimed") {
          // If this browser originally claimed the gift but lost the network response before saving locally, recover it idempotently!
          const existingKey = getOrCreateClaimerKey();
          if (existingKey) {
            try {
              const recoverRes = await fetch(`/api/gifts/${encodeURIComponent(giftToken)}/claim`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ claimerKey: existingKey }),
              });
              const recoverData = await recoverRes.json();
              if (active && recoverRes.ok && recoverData.ok && recoverData.cardSeed) {
                const recoveredSeed: CardSeed = recoverData.cardSeed;
                const notice = unlockCardInDex(recoveredSeed.cardId, "gift_pack");
                setDexNotice(notice);
                try {
                  window.localStorage.setItem(
                    `elfpack_claimed_gift_${giftToken}`,
                    JSON.stringify(recoveredSeed)
                  );
                } catch {
                  // ignore storage errors
                }
                setCardSeed(recoveredSeed);
                setUnlocked(false);
                setStage("unwrapping");
                return;
              }
            } catch {
              // fall through to already_claimed
            }
          }
          if (active) setStage("already_claimed");
        } else if (data.status === "expired") {
          setStage("expired");
        } else {
          setStage("ready_to_claim");
        }
      } catch {
        if (active) setStage("invalid");
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [giftToken]);

  const handleClaim = async () => {
    if (claiming) return;
    setClaiming(true);
    setClaimError(null);
    try {
      const claimerKey = getOrCreateClaimerKey();
      const res = await fetch(`/api/gifts/${encodeURIComponent(giftToken)}/claim`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(claimerKey ? { claimerKey } : {}),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (data.error === "already_claimed") {
          setStage("already_claimed");
          return;
        }
        if (data.error === "expired") {
          setStage("expired");
          return;
        }
        throw new Error(data.error || "claim_failed");
      }

      const nextSeed: CardSeed = data.cardSeed;
      const receiptKey = `elfpack_claimed_gift_${giftToken}`;
      let alreadyRecordedLocally = false;
      try {
        alreadyRecordedLocally = Boolean(window.localStorage.getItem(receiptKey));
        if (!alreadyRecordedLocally) {
          window.localStorage.setItem(receiptKey, JSON.stringify(nextSeed));
        }
      } catch {
        // ignore storage errors
      }
      // Immediately record in Dex once per browser so concurrent tabs claiming the same gift never double-credit!
      if (alreadyRecordedLocally) {
        const store = readDexStore();
        const rec = store[String(nextSeed.cardId)];
        setDexNotice({
          isNew: false,
          count: rec?.count ?? 1,
          totalUnlocked: Object.keys(store).length,
          persisted: true,
        });
      } else {
        const notice = unlockCardInDex(nextSeed.cardId, "gift_pack");
        setDexNotice(notice);
      }

      setCardSeed(nextSeed);
      setUnlocked(false);
      setStage("unwrapping");
    } catch {
      setClaimError(
        lang === "zh"
          ? "网络开小差了，请再点一次领取试试！"
          : "Could not reach server—please try claiming again."
      );
    } finally {
      setClaiming(false);
    }
  };

  const unlockBadgeText = dexNotice
    ? !dexNotice.persisted
      ? lang === "zh"
        ? "⚠ 浏览器禁止了本地存储，请立刻下载卡片图片保存"
        : "⚠ Browser storage blocked — download the card PNG to keep it"
      : dexNotice.isNew
        ? lang === "zh"
          ? `★ 收到好友赠卡 · 新卡入库 (${dexNotice.totalUnlocked}/100) ★`
          : `★ FRIEND GIFT CLAIMED · NEW DEX (${dexNotice.totalUnlocked}/100) ★`
        : lang === "zh"
          ? `★ 收到好友赠卡 · 现拥有 ×${dexNotice.count}（可继续转赠！） ★`
          : `★ FRIEND GIFT CLAIMED · NOW OWNED ×${dexNotice.count} ★`
    : null;

  const fromLabelZh = senderName ? `「${senderName}」` : "好友";
  const fromLabelEn = senderName ? senderName : "A friend";

  return (
    <SiteShell>
      <div className="max-w-3xl mx-auto">
        {stage === "loading" && (
          <div className="px-panel rounded-xl p-10 text-center font-arcade text-xs text-[#f2c14e]">
            {lang === "zh" ? "正在打开好友的圣诞赠卡信封..." : "OPENING FRIEND'S GIFT ENVELOPE..."}
          </div>
        )}

        {(stage === "invalid" || stage === "already_claimed" || stage === "expired") && (
          <div className="px-panel rounded-xl p-8 text-center space-y-4">
            <div className="text-4xl">{stage === "already_claimed" ? "🎁" : "❄️"}</div>
            <h1 className="text-xl sm:text-2xl text-[#f7f1e1] px-heading">
              {stage === "already_claimed"
                ? lang === "zh"
                  ? "这张好友赠卡已经被领走啦"
                  : "This gifted card has already been claimed"
                : stage === "expired"
                  ? lang === "zh"
                    ? "这张赠卡链接已过期（超过 14 天）"
                    : "This gift link has expired (14-day limit)"
                  : lang === "zh"
                    ? "赠卡链接无效"
                    : "Invalid gift card link"}
            </h1>
            <p className="text-sm text-[#a6c4b5] max-w-md mx-auto">
              {lang === "zh"
                ? "每张好友转赠卡仅限领取一次；不过你现在就可以免费手撕自己的 2026 圣诞卡包，集齐 100 张百卡图鉴！"
                : "Each gifted spare card can only be claimed once—but you can rip your own free 2026 Holiday ElfPack right now!"}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
              <Link href="/" className="px-btn px-btn-gold text-xs px-5 py-3">
                ✦ {lang === "zh" ? "免费撕一包" : "RIP A FREE PACK"}
              </Link>
              <Link href="/quiz" className="px-btn px-btn-red text-xs px-5 py-3">
                🎄 {lang === "zh" ? "测我的圣诞人格" : "HOLIDAY MBTI"}
              </Link>
              <Link href="/dex" className="px-btn px-btn-dark text-xs px-5 py-3">
                📖 {lang === "zh" ? "查看百卡图鉴" : "OPEN 100-CARD DEX"}
              </Link>
            </div>
          </div>
        )}

        {stage === "ready_to_claim" && (
          <div className="px-panel rounded-xl p-6 sm:p-10 text-center space-y-6 border-2 border-[#f2c14e]/60">
            <div className="inline-block font-arcade text-[10px] font-black px-3 py-1 border border-[#f2c14e] bg-[#142c21] text-[#f2c14e]">
              {lang === "zh" ? "ELFPACK · 好友转赠圣诞卡" : "ELFPACK · SPARE CARD GIFT"}
            </div>

            <div className="text-5xl">🎁✨</div>

            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl text-[#f7f1e1] px-heading">
                {lang === "zh"
                  ? `${fromLabelZh} 送了你一张 2026 圣诞像素卡！`
                  : `${fromLabelEn} gifted you a 2026 Holiday Pixel Card!`}
              </h1>
              <p className="text-sm text-[#b7d3c4] max-w-lg mx-auto leading-relaxed">
                {lang === "zh"
                  ? "卡面内容在拆开前完全保密——点击下方领取后即可 3D 手撕铝箔卡包，揭晓惊喜并直接入库你的百卡图鉴（仅限领取一次）。"
                  : "The card inside stays a mystery until you tear it open! Click below to claim and hand-tear your 3D foil pack—it unlocks straight into your 100-Card Dex."}
              </p>
            </div>

            {claimError && (
              <div className="text-xs text-[#fecdd3] bg-[#31111d] border border-[#e84a7f]/60 px-3 py-2 rounded max-w-md mx-auto">
                {claimError}
              </div>
            )}

            <div className="pt-1">
              <button
                type="button"
                disabled={claiming}
                onClick={handleClaim}
                className="px-btn px-btn-red text-sm px-8 py-4"
              >
                {claiming
                  ? lang === "zh"
                    ? "正在拆封领取..."
                    : "CLAIMING GIFT..."
                  : lang === "zh"
                    ? "🎁 领取并 3D 手撕拆包"
                    : "🎁 CLAIM & RIP 3D PACK"}
              </button>
            </div>
          </div>
        )}

        {stage === "unwrapping" && cardSeed && (
          <div className="space-y-5">
            <div className="text-center space-y-1">
              <div className="font-arcade text-[10px] font-black text-[#f2c14e] tracking-widest">
                {lang === "zh"
                  ? `🎁 来自 ${fromLabelZh} 的圣诞赠卡 · 已为你锁入图鉴`
                  : `🎁 GIFT FROM ${fromLabelEn.toUpperCase()} · SAVED TO YOUR DEX`}
              </div>
              <h1 className="text-xl sm:text-2xl text-[#f7f1e1] px-heading">
                {unlocked
                  ? lang === "zh"
                    ? "拆卡成功！收下这份圣诞惊喜吧"
                    : "Unwrapped! Enjoy your gifted card!"
                  : lang === "zh"
                    ? "向右滑动顶部撕口，看看 TA 送了你哪张卡！"
                    : "Slide the top seam right to reveal your friend's gift!"}
              </h1>
            </div>

            <FoilPack3D
              cardSeed={cardSeed}
              lang={lang}
              mode={unlocked ? "inspect" : "pack"}
              height={520}
              onUnlocked={() => setUnlocked(true)}
              unlockBadgeText={unlockBadgeText}
              isNewUnlock={Boolean(dexNotice?.isNew)}
            />

            {unlocked && (
              <>
                <CardSharePanel cardSeed={cardSeed} lang={lang} dexNotice={dexNotice} />
                <div className="px-panel rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <div className="font-bold text-[#f7f1e1]">
                      {lang === "zh" ? "也去撕几包回赠朋友？" : "Want to pull more cards & gift spares back?"}
                    </div>
                    <p className="text-xs sm:text-sm text-[#9ec0af] mt-0.5">
                      {lang === "zh"
                        ? "去独享模式免费撕包，抽到重复卡可以随时在图鉴里生成赠卡链接送给好友！"
                        : "Rip free solo packs—any duplicate card you pull can be gifted right back to your friends from your Dex!"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link href="/dex" className="px-btn px-btn-dark text-xs px-4 py-2.5">
                      📖 {lang === "zh" ? "看我的图鉴" : "MY DEX"}
                    </Link>
                    <Link href="/" className="px-btn px-btn-gold text-xs px-4 py-2.5">
                      ✦ {lang === "zh" ? "去撕新卡包" : "RIP MORE"}
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </SiteShell>
  );
}
