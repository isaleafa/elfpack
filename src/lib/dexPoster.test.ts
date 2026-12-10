import { describe, expect, it } from "vitest";
import { CARD_DEX } from "./cardDex";
import type { DexStoreMap } from "./collection";
import { buildDexPosterSummary } from "./dexPoster";

describe("buildDexPosterSummary", () => {
  it("computes empty dex totals accurately", () => {
    const summary = buildDexPosterSummary({});
    expect(summary.unlockedCount).toBe(0);
    expect(summary.totalCards).toBe(100);
    expect(summary.pct).toBe(0);
    expect(summary.totalSpares).toBe(0);
    expect(summary.featuredCards).toEqual([]);
    const totalAcrossTiers = summary.rarityBreakdown.reduce((acc, item) => acc + item.total, 0);
    expect(totalAcrossTiers).toBe(100);
  });

  it("sorts featured cards by rarity desc, then count desc, then id asc", () => {
    const naughty = CARD_DEX.find((c) => c.rarity === "NAUGHTY")!;
    const ur = CARD_DEX.find((c) => c.rarity === "UR")!;
    const ssrList = CARD_DEX.filter((c) => c.rarity === "SSR").slice(0, 2);
    const nCard = CARD_DEX.find((c) => c.rarity === "N")!;
    const now = "2026-12-10T00:00:00.000Z";

    const store: DexStoreMap = {
      [String(nCard.id)]: { cardId: nCard.id, count: 5, firstUnlockedAt: now, lastUnlockedAt: now, source: "solo" },
      [String(ssrList[0].id)]: { cardId: ssrList[0].id, count: 1, firstUnlockedAt: now, lastUnlockedAt: now, source: "solo" },
      [String(ssrList[1].id)]: { cardId: ssrList[1].id, count: 3, firstUnlockedAt: now, lastUnlockedAt: now, source: "solo" },
      [String(ur.id)]: { cardId: ur.id, count: 1, firstUnlockedAt: now, lastUnlockedAt: now, source: "solo" },
      [String(naughty.id)]: { cardId: naughty.id, count: 2, firstUnlockedAt: now, lastUnlockedAt: now, source: "solo" },
    };

    const summary = buildDexPosterSummary(store, 6);
    expect(summary.unlockedCount).toBe(5);
    expect(summary.totalSpares).toBe(4 + 2 + 1); // 7 spares
    expect(summary.featuredCards.map((f) => f.card.id)).toEqual([
      naughty.id,
      ur.id,
      ssrList[1].id, // higher count than ssrList[0]
      ssrList[0].id,
      nCard.id,
    ]);
    const naughtyTier = summary.rarityBreakdown.find((r) => r.rarity === "NAUGHTY");
    expect(naughtyTier?.owned).toBe(1);
  });
});
