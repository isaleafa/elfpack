"use client";

import React, { useEffect, useState } from "react";
import { renderDexPosterDataUrl } from "@/lib/dexPoster";
import type { DexStoreMap } from "@/lib/collection";
import type { HolidayMbtiProfile } from "@/lib/holidayMbti";
import type { Lang } from "@/lib/types";

export function DexPosterModal({
  store,
  lang,
  mbtiProfile,
  onClose,
}: {
  store: DexStoreMap;
  lang: Lang;
  mbtiProfile: HolidayMbtiProfile | null;
  onClose: () => void;
}) {
  const isZh = lang === "zh";
  const [collectorName, setCollectorName] = useState("");
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    setRendering(true);
    const timer = window.setTimeout(() => {
      void renderDexPosterDataUrl({
        store,
        lang,
        mbtiProfile,
        collectorName,
      }).then((url) => {
        if (!cancelled) {
          setPosterUrl(url);
          setRendering(false);
        }
      });
    }, collectorName ? 220 : 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [store, lang, mbtiProfile, collectorName]);

  const unlockedCount = Object.keys(store).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl px-panel rounded-2xl p-4 sm:p-6 border-2 border-[#f2c14e]/60 my-auto space-y-4"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={isZh ? "我的收藏战绩海报" : "My Collector Showcase Poster"}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#1e3a2d]">
          <div>
            <div className="font-arcade text-[10px] tracking-[0.14em] text-[#f2c14e]">
              COLLECTOR SHOWCASE POSTER
            </div>
            <h2 className="text-lg sm:text-xl font-black text-[#f7f1e1]">
              {isZh ? "🖼 我的百卡收藏战绩海报" : "🖼 My Vault Showcase Poster"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isZh ? "关闭战绩海报" : "Close poster preview"}
            className="px-btn px-btn-red text-xs px-3 py-1"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            maxLength={18}
            value={collectorName}
            onChange={(e) => setCollectorName(e.target.value)}
            placeholder={
              isZh ? "印上你的昵称（可选，如：圣诞欧皇）" : "Add your nickname (optional)"
            }
            className="flex-1 bg-[#08130e] border-2 border-[#2c5543] rounded px-3 py-2 text-xs text-[#f7f1e1] placeholder:text-[#5c7f6e] focus:outline-none focus:border-[#f2c14e]"
          />
          {posterUrl && (
            <a
              href={posterUrl}
              download={`elfpack-vault-${unlockedCount}-of-100.png`}
              className="px-btn px-btn-gold text-xs px-4 py-2 shrink-0 text-center"
            >
              ⬇ {isZh ? "下载高清海报 PNG" : "DOWNLOAD POSTER PNG"}
            </a>
          )}
        </div>

        <div className="relative rounded-xl border-2 border-[#1e3a2d] bg-[#07100c] p-3 flex flex-col items-center justify-center min-h-[360px]">
          {posterUrl ? (
            <img
              src={posterUrl}
              alt={isZh ? "精灵卡包收藏战绩海报" : "ElfPack Collector Showcase Poster"}
              className={`max-h-[62svh] w-auto rounded-lg border border-[#244938] shadow-[0_12px_32px_rgba(0,0,0,0.6)] transition-opacity ${
                rendering ? "opacity-60" : "opacity-100"
              }`}
            />
          ) : (
            <div className="font-ui-pixel text-xs text-[#f2c14e] py-16">
              {isZh ? "✦ 正在绘制复古像素战绩海报... ✦" : "✦ RENDERING SHOWCASE POSTER... ✦"}
            </div>
          )}
          <p className="font-arcade text-[11px] text-[#8fc4aa] mt-2.5 text-center">
            {isZh
              ? "手机端可直接长按上方海报保存到相册，发群晒出你的圣诞欧气"
              : "Long-press poster on mobile to save & share your holiday collection"}
          </p>
        </div>
      </div>
    </div>
  );
}
