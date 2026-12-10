import { describe, expect, it } from "vitest";
import { CARD_DEX } from "./cardDex";
import { fitWrappedText, wrapMixedText } from "./textWrap";

// Conservative width estimator matching bold PingFang SC / system sans on 512x720 card canvas
function estimateWidth(fontSize: number, text: string): number {
  let w = 0;
  for (const ch of text) {
    if (ch === " ") {
      w += fontSize * 0.34;
    } else if (/[\x20-\x7e]/.test(ch)) {
      w += fontSize * 0.62;
    } else {
      w += fontSize * 1.02;
    }
  }
  return w;
}

describe("Mixed CJK/Latin card text wrapping & 100-card overflow guard", () => {
  it("wraps mixed Chinese + English-space quotes (like #099 VIP!) without overflowing maxWidth", () => {
    const text = "「平安夜零点捂着圆肚皮笑到打鸣，把全网淘气黑名单笑成了年度限定 VIP！」";
    const maxWidth = 396;
    const lines = wrapMixedText(text, maxWidth, (s) => estimateWidth(15, s));
    expect(lines.length).toBeGreaterThanOrEqual(2);
    for (const line of lines) {
      expect(estimateWidth(15, line)).toBeLessThanOrEqual(maxWidth);
      expect(/^[，。！？、：；」』]/.test(line)).toBe(false);
    }
    expect(lines.join("").replace(/\s+/g, "")).toBe(text.replace(/\s+/g, ""));
  });

  it("fits EVERY single card quote (all 100 ZH & all 100 EN) inside the 3D quote box with zero truncation or overflow", () => {
    const maxWidth = 396;
    const maxHeight = 56; // inside 68px tall box (6px vertical padding top & bottom)
    const zhSizes = [16, 15, 14, 13, 12];
    const enSizes = [15, 14, 13, 12, 11];

    for (const card of CARD_DEX) {
      const zhQuote = `「${card.quoteZh}」`;
      const zhFit = fitWrappedText(zhQuote, maxWidth, maxHeight, zhSizes, 1.38, estimateWidth);
      const zhHeight = zhFit.fontSize + (zhFit.lines.length - 1) * zhFit.lineHeight;
      expect(zhHeight, `ZH card #${card.id} height overflow`).toBeLessThanOrEqual(maxHeight);
      expect(zhFit.lines.join("").replace(/\s+/g, ""), `ZH card #${card.id} truncated`).toBe(
        zhQuote.replace(/\s+/g, "")
      );
      for (const line of zhFit.lines) {
        expect(estimateWidth(zhFit.fontSize, line), `ZH card #${card.id} line overflow: ${line}`).toBeLessThanOrEqual(
          maxWidth
        );
        expect(/^[，。！？、：；」』]/.test(line), `ZH card #${card.id} orphan punct: ${line}`).toBe(
          false
        );
      }

      const enQuote = `"${card.quoteEn}"`;
      const enFit = fitWrappedText(enQuote, maxWidth, maxHeight, enSizes, 1.32, estimateWidth);
      const enHeight = enFit.fontSize + (enFit.lines.length - 1) * enFit.lineHeight;
      expect(enHeight, `EN card #${card.id} height overflow`).toBeLessThanOrEqual(maxHeight);
      expect(enFit.lines.join("").replace(/\s+/g, ""), `EN card #${card.id} truncated`).toBe(
        enQuote.replace(/\s+/g, "")
      );
      for (const line of enFit.lines) {
        expect(estimateWidth(enFit.fontSize, line), `EN card #${card.id} line overflow: ${line}`).toBeLessThanOrEqual(
          maxWidth
        );
      }
    }
  });
});
