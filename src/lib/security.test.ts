import { afterEach, describe, expect, it, vi } from "vitest";
import { checkRateLimit, clearRateLimits } from "./security";

describe("checkRateLimit per-bucket windows", () => {
  afterEach(() => {
    clearRateLimits();
    vi.restoreAllMocks();
  });

  it("keeps 1-hour buckets intact when a 1-minute bucket triggers sweep", () => {
    let now = 1_700_000_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);

    const first = checkRateLimit("gift:ip:1", { limit: 1, windowMs: 60 * 60 * 1000 });
    expect(first.allowed).toBe(true);

    const second = checkRateLimit("gift:ip:1", { limit: 1, windowMs: 60 * 60 * 1000 });
    expect(second.allowed).toBe(false);

    // Advance 61 seconds and hit a 1-minute bucket (like /api/track) to trigger sweep()
    now += 61_000;
    const trackHit = checkRateLimit("track:1", { limit: 300, windowMs: 60 * 1000 });
    expect(trackHit.allowed).toBe(true);

    // The 1-hour gift bucket must STILL be rate-limited!
    const third = checkRateLimit("gift:ip:1", { limit: 1, windowMs: 60 * 60 * 1000 });
    expect(third.allowed).toBe(false);
  });
});
