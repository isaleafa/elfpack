import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  flushAnalyticsToDisk,
  getAnalyticsSnapshot,
  recordAnalyticsEvent,
  resetAnalyticsMemoryForTests,
} from "./analyticsStorage";

describe("analyticsStorage", () => {
  let tmpDir = "";
  const prevDataDir = process.env.ELFPACK_DATA_DIR;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "elfpack-analytics-"));
    process.env.ELFPACK_DATA_DIR = tmpDir;
    resetAnalyticsMemoryForTests();
  });

  afterEach(async () => {
    resetAnalyticsMemoryForTests();
    if (prevDataDir === undefined) delete process.env.ELFPACK_DATA_DIR;
    else process.env.ELFPACK_DATA_DIR = prevDataDir;
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it("aggregates PV, deduplicated UV, single/five draws, rarities, rare feed, and MBTI counts", async () => {
    const now = Date.UTC(2026, 11, 9, 10, 0, 0); // 2026-12-09 18:00 UTC+8

    await recordAnalyticsEvent({ type: "pageview", path: "/", vid: "user-alpha" }, now);
    await recordAnalyticsEvent({ type: "pageview", path: "/dex", vid: "user-alpha" }, now);
    await recordAnalyticsEvent({ type: "pageview", path: "/", vid: "user-beta" }, now);
    await recordAnalyticsEvent(
      { type: "draw_single", cardId: 39, rarity: "NAUGHTY", vid: "user-alpha" },
      now
    );
    await recordAnalyticsEvent(
      {
        type: "draw_five",
        vid: "user-beta",
        cards: [
          { cardId: 1, rarity: "N" },
          { cardId: 2, rarity: "N" },
          { cardId: 10, rarity: "SR" },
          { cardId: 15, rarity: "SSR" },
          { cardId: 20, rarity: "UR" },
        ],
      },
      now
    );
    await recordAnalyticsEvent({ type: "quiz_complete", mbtiCode: "CWEG", vid: "user-beta" }, now);

    const snap = await getAnalyticsSnapshot(now);
    expect(snap.totalPageViews).toBe(3);
    expect(snap.todayPageViews).toBe(3);
    expect(snap.uniqueVisitorsTotal).toBe(2);
    expect(snap.todayUniqueVisitors).toBe(2);
    expect(snap.singleDraws).toBe(1);
    expect(snap.fiveDraws).toBe(1);
    expect(snap.totalCardsDrawn).toBe(6);
    expect(snap.rarityCounts).toEqual({ N: 2, SR: 1, SSR: 1, UR: 1, NAUGHTY: 1 });
    expect(snap.quizCompleted).toBe(1);
    expect(snap.mbtiCounts).toEqual({ CWEG: 1 });
    expect(snap.recentRareDrops).toHaveLength(3);
    expect(snap.recentRareDrops[0]?.rarity).toBe("UR");
    expect(snap.daily[0]).toEqual({
      date: "2026-12-09",
      pv: 3,
      uv: 2,
      cards: 6,
      quizzes: 1,
    });
  });

  it("persists atomically to disk and restores cleanly after restart", async () => {
    const now = Date.UTC(2026, 11, 9, 12, 0, 0);
    await recordAnalyticsEvent({ type: "pageview", path: "/", vid: "v1" }, now);
    await recordAnalyticsEvent({ type: "draw_single", cardId: 7, rarity: "NAUGHTY", vid: "v1" }, now);
    await flushAnalyticsToDisk();

    // Simulate container restart by dropping in-memory state
    resetAnalyticsMemoryForTests();

    const restored = await getAnalyticsSnapshot(now);
    expect(restored.totalPageViews).toBe(1);
    expect(restored.uniqueVisitorsTotal).toBe(1);
    expect(restored.singleDraws).toBe(1);
    expect(restored.rarityCounts.NAUGHTY).toBe(1);
    expect(restored.recentRareDrops[0]?.cardId).toBe(7);
  });
});
