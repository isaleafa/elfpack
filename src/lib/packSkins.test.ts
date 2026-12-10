import { describe, expect, it } from "vitest";
import { CARD_DEX } from "./cardDex";
import type { DexStoreMap } from "./collection";
import { getPackSkinById, hasUnlockedRainbowCard, PACK_SKINS } from "./packSkins";

function makeStore(ids: number[]): DexStoreMap {
  const out: DexStoreMap = {};
  const now = "2026-12-10T00:00:00.000Z";
  for (const id of ids) {
    out[String(id)] = {
      cardId: id,
      count: 1,
      firstUnlockedAt: now,
      lastUnlockedAt: now,
      source: "solo",
    };
  }
  return out;
}

describe("packSkins unlock rules", () => {
  const nonRainbowIds = CARD_DEX.filter((c) => c.rarity !== "NAUGHTY").map((c) => c.id);
  const firstRainbowId = CARD_DEX.find((c) => c.rarity === "NAUGHTY")!.id;

  it("unlocks only classic when dex is empty", () => {
    const empty: DexStoreMap = {};
    expect(PACK_SKINS.filter((s) => s.isUnlocked(empty)).map((s) => s.id)).toEqual(["classic"]);
  });

  it("unlocks aurora at 10 cards and obsidian at 30 cards", () => {
    const store9 = makeStore(nonRainbowIds.slice(0, 9));
    expect(getPackSkinById("aurora").isUnlocked(store9)).toBe(false);

    const store10 = makeStore(nonRainbowIds.slice(0, 10));
    expect(getPackSkinById("aurora").isUnlocked(store10)).toBe(true);
    expect(getPackSkinById("obsidian").isUnlocked(store10)).toBe(false);

    const store30 = makeStore(nonRainbowIds.slice(0, 30));
    expect(getPackSkinById("obsidian").isUnlocked(store30)).toBe(true);
    expect(getPackSkinById("prism").isUnlocked(store30)).toBe(false);
  });

  it("unlocks prism as soon as any NAUGHTY rainbow card is owned", () => {
    const store = makeStore([firstRainbowId]);
    expect(hasUnlockedRainbowCard(store)).toBe(true);
    expect(getPackSkinById("prism").isUnlocked(store)).toBe(true);
    expect(getPackSkinById("aurora").isUnlocked(store)).toBe(false);
  });
});
