import { describe, expect, it } from "vitest";
import { CARD_DEX } from "./cardDex";
import {
  ALL_MBTI_CODES,
  HOLIDAY_MBTI_PROFILES,
  MBTI_QUESTIONS,
  scoreHolidayMbti,
  type HolidayMbtiCode,
  type LikertScore,
} from "./holidayMbti";

describe("16-Type Holiday MBTI Likert scoring engine", () => {
  it("defines exactly 16 unique personalities with valid card IDs and match references", () => {
    expect(ALL_MBTI_CODES).toHaveLength(16);
    const validCardIds = new Set(CARD_DEX.map((c) => c.id));
    const namesEn = new Set<string>();
    const namesZh = new Set<string>();

    for (const code of ALL_MBTI_CODES) {
      const p = HOLIDAY_MBTI_PROFILES[code];
      expect(p.code).toBe(code);
      expect(validCardIds.has(p.signatureCardId)).toBe(true);
      expect(HOLIDAY_MBTI_PROFILES[p.bestMatchCode]).toBeDefined();
      expect(HOLIDAY_MBTI_PROFILES[p.chaosRivalCode]).toBeDefined();
      expect(p.bestMatchCode).not.toBe(code);
      expect(p.chaosRivalCode).not.toBe(code);
      namesEn.add(p.nameEn);
      namesZh.add(p.nameZh);
    }

    expect(namesEn.size).toBe(16);
    expect(namesZh.size).toBe(16);
  });

  it("has 16 balanced forward+reverse questions (4 per axis) and reaches all 16 codes", () => {
    expect(MBTI_QUESTIONS).toHaveLength(16);

    const perAxisCount: Record<string, number> = {};
    const perLetterCount: Record<string, number> = {};
    for (const q of MBTI_QUESTIONS) {
      perAxisCount[q.axis] = (perAxisCount[q.axis] ?? 0) + 1;
      perLetterCount[q.targetLetter] = (perLetterCount[q.targetLetter] ?? 0) + 1;
    }
    expect(perAxisCount).toEqual({ CP: 4, WK: 4, EL: 4, GM: 4 });
    // 2 forward + 2 reverse statements on every single axis
    expect(perLetterCount).toEqual({ C: 2, P: 2, W: 2, K: 2, E: 2, L: 2, G: 2, M: 2 });

    // Verify all 16 target codes are cleanly reachable
    const reached = new Set<HolidayMbtiCode>();
    for (const targetCode of ALL_MBTI_CODES) {
      const answers: Record<string, LikertScore> = {};
      for (const q of MBTI_QUESTIONS) {
        const targetChar =
          q.axis === "CP"
            ? targetCode[0]
            : q.axis === "WK"
              ? targetCode[1]
              : q.axis === "EL"
                ? targetCode[2]
                : targetCode[3];
        answers[q.id] = q.targetLetter === targetChar ? 2 : -2;
      }
      const res = scoreHolidayMbti(answers);
      expect(res.code).toBe(targetCode);
      reached.add(res.code);
      for (const ax of res.axes) {
        expect(ax.leftPct + ax.rightPct).toBe(100);
        expect(ax.leftPct).not.toBe(50);
      }
    }
    expect(reached.size).toBe(16);
  });

  it("produces continuous nuanced percentages from Likert scoring (not just binary extremes)", () => {
    const distinctPcts = new Set<number>();
    const choices: LikertScore[] = [-2, -1, 0, 1, 2];
    // Vary the 4 CP questions independently across the 5-point scale
    for (const a of choices) {
      for (const b of choices) {
        const res = scoreHolidayMbti({ q1: a, q5: b, q9: 0, q13: 0 });
        distinctPcts.add(res.axes[0].leftPct);
        expect(res.axes[0].leftPct).toBeGreaterThanOrEqual(12);
        expect(res.axes[0].leftPct).toBeLessThanOrEqual(88);
        expect(res.axes[0].leftPct).not.toBe(50);
      }
    }
    expect(distinctPcts.size).toBeGreaterThanOrEqual(10);
  });
});
