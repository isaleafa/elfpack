"use client";

import React, { useEffect, useRef, useState } from "react";
import { DEX_UPDATED_EVENT, readDexStore, type DexStoreMap } from "@/lib/collection";
import {
  PACK_SKINS,
  PACK_SKIN_UPDATED_EVENT,
  readSelectedPackSkin,
  saveSelectedPackSkin,
  type PackSkinDefinition,
  type PackSkinId,
} from "@/lib/packSkins";
import { playDexSelectBlip, playLockedBump } from "@/lib/sfx";
import type { Lang } from "@/lib/types";

export function usePackSkinState() {
  const [store, setStore] = useState<DexStoreMap>({});
  const [packSkin, setPackSkin] = useState<PackSkinId>("classic");

  useEffect(() => {
    const sync = () => {
      const nextStore = readDexStore();
      setStore(nextStore);
      setPackSkin(readSelectedPackSkin(nextStore));
    };
    sync();
    window.addEventListener(DEX_UPDATED_EVENT, sync);
    window.addEventListener(PACK_SKIN_UPDATED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(DEX_UPDATED_EVENT, sync);
      window.removeEventListener(PACK_SKIN_UPDATED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const selectSkin = (skinId: PackSkinId) => {
    setPackSkin(skinId);
    saveSelectedPackSkin(skinId);
  };

  return { store, packSkin, selectSkin };
}

export function PackSkinSelector({
  lang,
  store,
  selectedSkin,
  onSelectSkin,
}: {
  lang: Lang;
  store: DexStoreMap;
  selectedSkin: PackSkinId;
  onSelectSkin: (skinId: PackSkinId) => void;
}) {
  const isZh = lang === "zh";
  const [lockedHint, setLockedHint] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const unlockedCount = Object.keys(store).length;

  const handleClick = (skin: PackSkinDefinition, unlocked: boolean) => {
    if (!unlocked) {
      playLockedBump();
      const progressSuffix =
        skin.id === "aurora"
          ? isZh
            ? `（当前 ${unlockedCount}/10）`
            : ` (${unlockedCount}/10)`
          : skin.id === "obsidian"
            ? isZh
              ? `（当前 ${unlockedCount}/30）`
              : ` (${unlockedCount}/30)`
            : "";
      setLockedHint(
        isZh
          ? `🔒 「${skin.nameZh}」：${skin.unlockHintZh}${progressSuffix}`
          : `🔒 ${skin.nameEn}: ${skin.unlockHintEn}${progressSuffix}`
      );
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setLockedHint(null), 3600);
      return;
    }

    setLockedHint(null);
    if (selectedSkin !== skin.id) {
      playDexSelectBlip();
      onSelectSkin(skin.id);
    }
  };

  return (
    <div className="flex flex-col items-center gap-1.5 pt-0.5">
      <div
        role="group"
        aria-label={isZh ? "铝箔卡包皮肤" : "Foil pack skin"}
        className="inline-flex items-center justify-center gap-1.5 flex-wrap px-2 py-1 rounded-xl border border-[#1f3b2e] bg-[#091510]/85"
      >
        <span className="font-ui-pixel text-[11px] text-[#83a996] px-1">
          {isZh ? "包装" : "FOIL"}
        </span>
        {PACK_SKINS.map((skin) => {
          const unlocked = skin.isUnlocked(store);
          const active = selectedSkin === skin.id && unlocked;
          return (
            <button
              key={skin.id}
              type="button"
              onClick={() => handleClick(skin, unlocked)}
              aria-pressed={active}
              title={isZh ? `${skin.nameZh} · ${skin.unlockHintZh}` : `${skin.nameEn} · ${skin.unlockHintEn}`}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-ui-pixel transition-colors cursor-pointer ${
                active
                  ? "border-[#f2c14e] bg-[#1a3829] text-[#fff5c8] shadow-[0_0_12px_rgba(242,193,78,0.2)]"
                  : unlocked
                    ? "border-[#254737] bg-[#0e2018] text-[#c7ddd2] hover:border-[#568f74] hover:text-[#f7f1e1]"
                    : "border-[#1a3026] bg-[#0a1510] text-[#6d8f7e] hover:border-[#395e4c]"
              }`}
            >
              <span
                aria-hidden
                className="w-3 h-3 rounded-[3px] border shrink-0"
                style={{
                  background: skin.swatchBg,
                  borderColor: unlocked ? skin.swatchBorder : "#3a5448",
                  opacity: unlocked ? 1 : 0.55,
                }}
              />
              <span>{isZh ? skin.nameZh : skin.nameEn}</span>
              {!unlocked && <span className="text-[10px] opacity-80">🔒</span>}
            </button>
          );
        })}
      </div>

      {lockedHint && (
        <div
          role="status"
          className="font-arcade text-[11px] px-3 py-1 rounded border border-[#f2c14e]/55 bg-[#17261c]/95 text-[#ffe599] text-center"
        >
          {lockedHint}
        </div>
      )}
    </div>
  );
}
