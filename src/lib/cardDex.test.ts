import { describe, expect, it } from "vitest";
import { CARD_DEX, getDexCardById, pullDexCard } from "./cardDex";
import { generateCardSeed, resolveCardFromSeed } from "./cards";
import { decodeDexSaveCode, encodeDexSaveCode, type DexStoreMap } from "./collection";
import type { Rarity, RecipientAnswers } from "./types";

describe("100-card ElfPack Collection Dex invariants", () => {
  it("contains exactly 100 unique cards numbered 1..100 continuously", () => {
    expect(CARD_DEX).toHaveLength(100);
    const ids = CARD_DEX.map((c) => c.id);
    expect(ids).toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
    expect(CARD_DEX[0]?.cardNo).toBe("NO. 001 // 2026");
    expect(CARD_DEX[99]?.cardNo).toBe("NO. 100 // 2026");
  });

  it("matches the published rarity distribution (33 N / 28 SR / 18 SSR / 8 UR / 13 NAUGHTY)", () => {
    const counts: Record<Rarity, number> = {
      N: 0,
      SR: 0,
      SSR: 0,
      UR: 0,
      NAUGHTY: 0,
    };
    for (const card of CARD_DEX) {
      counts[card.rarity] += 1;
    }
    expect(counts).toEqual({
      N: 33,
      SR: 28,
      SSR: 18,
      UR: 8,
      NAUGHTY: 13,
    });
  });

  it("has 100 unique English names, 100 unique Chinese names, and 100 unique visual 4-tuples", () => {
    const enNames = new Set(CARD_DEX.map((c) => c.nameEn));
    const zhNames = new Set(CARD_DEX.map((c) => c.nameZh));
    const visualTuples = new Set(
      CARD_DEX.map(
        (c) =>
          `${c.visual.archetype}|${c.visual.paletteVariant}|${c.visual.accessory}|${c.visual.scene}`
      )
    );
    expect(enNames.size).toBe(100);
    expect(zhNames.size).toBe(100);
    expect(visualTuples.size).toBe(100);
  });

  it("produces valid cardId (1..100) and non-negative quoteIdx across 500 draws", () => {
    const sampleAnswers: RecipientAnswers = {
      vibes: ["cozy_home", "tech_desk"],
      excludes: ["no_scent"],
      deliveryPref: "prefer_instant",
      chaosTrait: "meme_lord",
    };

    const altAnswers: RecipientAnswers = {
      vibes: ["out_exp", "food_treat"],
      excludes: ["no_exclude"],
      deliveryPref: "any_good",
      chaosTrait: "cozy_gremlin",
    };

    const seenIds = new Set<number>();
    const owned = new Set<number>();

    for (let i = 0; i < 500; i++) {
      const seed = generateCardSeed(i % 2 === 0 ? sampleAnswers : altAnswers, `seed-${i}`, owned);
      expect(Number.isInteger(seed.cardId)).toBe(true);
      expect(seed.cardId).toBeGreaterThanOrEqual(1);
      expect(seed.cardId).toBeLessThanOrEqual(100);
      expect(seed.quoteIdx === 0 || seed.quoteIdx === 1).toBe(true);

      const dexCard = getDexCardById(seed.cardId);
      expect(dexCard.id).toBe(seed.cardId);
      expect(dexCard.rarity).toBe(seed.rarity);

      const resolved = resolveCardFromSeed(seed);
      expect(resolved.id).toBe(seed.cardId);
      expect(resolved.nameEn.length).toBeGreaterThan(0);
      expect(resolved.nameZh.length).toBeGreaterThan(0);

      seenIds.add(seed.cardId);
      if (owned.size < 95) owned.add(seed.cardId);
    }

    // Gentle duplicate protection + open pool should cover a broad slice of all 100 cards
    expect(seenIds.size).toBeGreaterThanOrEqual(75);
  });

  it("follows chase TCG drop odds (60.9% N / 28% SR / 10% SSR / 1% UR / 0.1% NAUGHTY) across 20000 pulls", () => {
    const counts: Record<Rarity, number> = { N: 0, SR: 0, SSR: 0, UR: 0, NAUGHTY: 0 };
    const N = 20000;
    for (let i = 0; i < N; i++) {
      const card = pullDexCard(null, `odds-check-${i}`);
      counts[card.rarity] += 1;
    }
    expect(counts.N / N).toBeGreaterThan(0.59);
    expect(counts.N / N).toBeLessThan(0.63);
    expect(counts.SR / N).toBeGreaterThan(0.26);
    expect(counts.SR / N).toBeLessThan(0.30);
    expect(counts.SSR / N).toBeGreaterThan(0.085);
    expect(counts.SSR / N).toBeLessThan(0.115);
    expect(counts.UR / N).toBeGreaterThan(0.006);
    expect(counts.UR / N).toBeLessThan(0.015);
    expect(counts.NAUGHTY / N).toBeGreaterThan(0.0002);
    expect(counts.NAUGHTY / N).toBeLessThan(0.0025);
  });

  it("maintains an exact ~50% new-card rate when the pool has both owned and unowned cards", () => {
    // Own 1 card of each rarity (#002 N, #003 SR, #005 SSR, #018 UR, #007 NAUGHTY)
    const owned = new Set<number>([2, 3, 5, 18, 7]);
    let newCount = 0;
    const N = 10000;
    for (let i = 0; i < N; i++) {
      const card = pullDexCard(null, `novelty-rate-${i}`, owned);
      if (!owned.has(card.id)) newCount += 1;
    }
    const rate = newCount / N;
    expect(rate).toBeGreaterThan(0.47);
    expect(rate).toBeLessThan(0.53);
  });

  it("round-trips compact 28-char save codes for empty, partial, and full 100/100 dexes", () => {
    const now = "2026-12-09T00:00:00.000Z";
    const mkStore = (ids: number[]): DexStoreMap =>
      Object.fromEntries(
        ids.map((id) => [
          String(id),
          { cardId: id, count: 1, firstUnlockedAt: now, lastUnlockedAt: now, source: "solo" },
        ])
      );

    // Empty
    const emptyCode = encodeDexSaveCode({});
    expect(emptyCode).toMatch(/^ELFPACK1-[A-Za-z0-9_-]{19}$/);
    expect(decodeDexSaveCode(emptyCode)).toEqual({ ok: true, cardIds: [] });

    // Partial
    const sampleIds = [1, 7, 18, 42, 99, 100];
    const partialCode = encodeDexSaveCode(mkStore(sampleIds));
    expect(decodeDexSaveCode(partialCode)).toEqual({ ok: true, cardIds: sampleIds });

    // Full 100/100 Dex
    const allIds = Array.from({ length: 100 }, (_, i) => i + 1);
    const fullCode = encodeDexSaveCode(mkStore(allIds));
    expect(fullCode).toHaveLength(28);
    expect(decodeDexSaveCode(fullCode)).toEqual({ ok: true, cardIds: allIds });

    // Tampered checksum rejected
    const lastChar = fullCode.at(-1) === "A" ? "B" : "A";
    const tampered = fullCode.slice(0, -1) + lastChar;
    expect(decodeDexSaveCode(tampered)).toEqual({ ok: false, error: "bad_checksum" });
    expect(decodeDexSaveCode("INVALID-CODE")).toEqual({ ok: false, error: "invalid_format" });
  });
});
