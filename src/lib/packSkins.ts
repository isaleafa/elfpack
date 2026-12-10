import { CARD_DEX } from "./cardDex";
import type { DexStoreMap } from "./collection";

export type PackSkinId = "classic" | "aurora" | "obsidian" | "prism";

export interface PackSkinDefinition {
  id: PackSkinId;
  nameZh: string;
  nameEn: string;
  unlockHintZh: string;
  unlockHintEn: string;
  /** Compact swatch colors for the selector chip & 2D fallback */
  swatchBg: string;
  swatchBorder: string;
  fallbackGradient: string;
  fallbackAccent: string;
  isUnlocked: (store: DexStoreMap) => boolean;
}

const PACK_SKIN_STORAGE_KEY = "elfpack_pack_skin_v1";
export const PACK_SKIN_UPDATED_EVENT = "elfpack-pack-skin-updated";

const NAUGHTY_CARD_IDS = new Set(
  CARD_DEX.filter((card) => card.rarity === "NAUGHTY").map((card) => String(card.id))
);

export function hasUnlockedRainbowCard(store: DexStoreMap): boolean {
  for (const key of Object.keys(store)) {
    if (NAUGHTY_CARD_IDS.has(key)) return true;
  }
  return false;
}

export const PACK_SKINS: PackSkinDefinition[] = [
  {
    id: "classic",
    nameZh: "红金圣诞",
    nameEn: "Classic Red",
    unlockHintZh: "默认解锁",
    unlockHintEn: "Default",
    swatchBg: "linear-gradient(135deg, #df3528 0%, #8f1610 100%)",
    swatchBorder: "#f2c14e",
    fallbackGradient: "from-[#d93829] via-[#b82018] to-[#7c110b]",
    fallbackAccent: "#f2c14e",
    isUnlocked: () => true,
  },
  {
    id: "aurora",
    nameZh: "极光冰蓝",
    nameEn: "Aurora Ice",
    unlockHintZh: "图鉴收集满 10 张解锁",
    unlockHintEn: "Unlock 10 Dex cards",
    swatchBg: "linear-gradient(135deg, #1b78a8 0%, #0d3a5c 60%, #17785b 100%)",
    swatchBorder: "#7dd3fc",
    fallbackGradient: "from-[#1a6b96] via-[#11456b] to-[#082138]",
    fallbackAccent: "#7dd3fc",
    isUnlocked: (store) => Object.keys(store).length >= 10,
  },
  {
    id: "obsidian",
    nameZh: "黑金典藏",
    nameEn: "Obsidian Gold",
    unlockHintZh: "图鉴收集满 30 张解锁",
    unlockHintEn: "Unlock 30 Dex cards",
    swatchBg: "linear-gradient(135deg, #2b2733 0%, #101014 68%, #6d4d12 100%)",
    swatchBorder: "#f5c542",
    fallbackGradient: "from-[#27242e] via-[#15141a] to-[#08080b]",
    fallbackAccent: "#f5c542",
    isUnlocked: (store) => Object.keys(store).length >= 30,
  },
  {
    id: "prism",
    nameZh: "霓虹隐藏",
    nameEn: "Prism Secret",
    unlockHintZh: "抽到任意 0.1% 彩虹隐藏卡解锁",
    unlockHintEn: "Pull any 0.1% Rainbow card",
    swatchBg: "linear-gradient(135deg, #ff4d6d 0%, #a855f7 48%, #38bdf8 100%)",
    swatchBorder: "#ffffff",
    fallbackGradient: "from-[#7a1e6c] via-[#411a6e] to-[#133b5c]",
    fallbackAccent: "#f5c542",
    isUnlocked: (store) => hasUnlockedRainbowCard(store),
  },
];

export function getPackSkinById(id: PackSkinId): PackSkinDefinition {
  return PACK_SKINS.find((s) => s.id === id) ?? PACK_SKINS[0];
}

export function isValidPackSkinId(value: string | null): value is PackSkinId {
  return value === "classic" || value === "aurora" || value === "obsidian" || value === "prism";
}

export function readSelectedPackSkin(store: DexStoreMap): PackSkinId {
  if (typeof window === "undefined") return "classic";
  try {
    const raw = window.localStorage.getItem(PACK_SKIN_STORAGE_KEY);
    if (!isValidPackSkinId(raw)) return "classic";
    const def = getPackSkinById(raw);
    return def.isUnlocked(store) ? def.id : "classic";
  } catch {
    return "classic";
  }
}

export function saveSelectedPackSkin(skinId: PackSkinId): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PACK_SKIN_STORAGE_KEY, skinId);
    window.dispatchEvent(new CustomEvent(PACK_SKIN_UPDATED_EVENT, { detail: { skinId } }));
  } catch {
    // ignore storage errors
  }
}
