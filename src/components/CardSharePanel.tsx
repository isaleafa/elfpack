"use client";

import React from "react";
import Link from "next/link";
import type { CardSeed, Lang } from "@/lib/types";
import { CARD_ART_VERSION } from "@/lib/cardArt";
import { getCopy } from "@/lib/i18n";

interface CardSharePanelProps {
  cardSeed: CardSeed;
  lang: Lang;
  dexNotice?: { isNew: boolean; count: number; totalUnlocked: number } | null;
}

export function buildCardPngUrl(seed: CardSeed, lang: Lang): string {
  const cardId = typeof seed.cardId === "number" && seed.cardId >= 1 && seed.cardId <= 100 ? seed.cardId : 42;
  return `/api/card-png/${String(cardId).padStart(3, "0")}-${lang}-v${CARD_ART_VERSION}.png`;
}

export function CardSharePanel({ cardSeed, lang, dexNotice = null }: CardSharePanelProps) {
  const t = getCopy(lang);
  const pngUrl = buildCardPngUrl(cardSeed, lang);

  return (
    <div className="px-panel rounded-xl p-5 sm:p-6 mt-5">
      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6 items-center">
        <div className="mx-auto w-[220px] sm:w-[240px]">
          <img
            src={pngUrl}
            alt="ElfPack Collectible Card PNG"
            className="w-full h-auto rounded-lg border-2 border-[#070c09] shadow-[5px_5px_0_#070c09]"
          />
        </div>

        <div className="space-y-4">
          {dexNotice && (
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded border font-arcade text-[11px] font-black ${
                dexNotice.isNew
                  ? "bg-[#123d28] border-[#3ee07f] text-[#86efac]"
                  : "bg-[#1a2c24] border-[#f2c14e]/60 text-[#ffe599]"
              }`}
            >
              <span>
                {dexNotice.isNew
                  ? lang === "zh"
                    ? `★ NEW! 新卡入库图鉴（进度 ${dexNotice.totalUnlocked} / 100）`
                    : `★ NEW DEX ENTRY! COLLECTED ${dexNotice.totalUnlocked} / 100`
                  : lang === "zh"
                    ? `已拥有 ×${dexNotice.count}（多余 ${dexNotice.count - 1} 张可在图鉴赠给好友）`
                    : `OWNED ×${dexNotice.count} (${dexNotice.count - 1} spare giftable in Dex)`}
              </span>
            </div>
          )}

          <div>
            <div className="font-arcade text-[10px] tracking-widest text-[#f2c14e] mb-1">
              750 × 1050 STATIC PNG
            </div>
            <h3 className="text-lg font-black text-[#f7f1e1]">{t.savePngTitle}</h3>
            <p className="text-sm text-[#a8c6b7] mt-1">{t.savePngHint}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={pngUrl}
              download={`elfpack-${String(cardSeed.cardId).padStart(3, "0")}-${lang}.png`}
              className="px-btn px-btn-gold text-xs px-4 py-2.5"
            >
              ⬇ {t.downloadPng}
            </a>
            <Link href="/dex" className="px-btn px-btn-dark text-xs px-4 py-2.5">
              📖 {lang === "zh" ? "打开百卡图鉴" : "OPEN 100-CARD DEX"}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
