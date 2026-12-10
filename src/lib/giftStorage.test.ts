import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { GET as getGift } from "@/app/api/gifts/[giftToken]/route";
import { POST as claimGift } from "@/app/api/gifts/[giftToken]/claim/route";
import {
  claimCardGiftAtomic,
  createCardGift,
  findCardGiftByHash,
} from "./giftStorage";
import { generateToken, sha256Hex } from "./security";

const dataDir = mkdtempSync(path.join(tmpdir(), "elfpack-gifts-"));
process.env.ELFPACK_DATA_DIR = dataDir;
delete process.env.DATABASE_URL;

beforeEach(() => {
  for (const entry of readdirSync(dataDir)) {
    rmSync(path.join(dataDir, entry), { recursive: true, force: true });
  }
});

afterAll(() => {
  rmSync(dataDir, { recursive: true, force: true });
});

const DAY_MS = 24 * 60 * 60 * 1000;

async function seedGift(overrides: { expiresAt?: string; senderName?: string | null } = {}) {
  const giftToken = generateToken();
  const giftTokenHash = sha256Hex(giftToken);
  const gift = await createCardGift({
    giftTokenHash,
    cardId: 42,
    senderName: "senderName" in overrides ? overrides.senderName : "Nova",
    lang: "zh",
    ...(overrides.expiresAt ? { expiresAt: overrides.expiresAt } : {}),
  });
  return { giftToken, giftTokenHash, gift };
}

describe("createCardGift", () => {
  it("stores the hash only and defaults to a 14-day expiry", async () => {
    const { giftToken, giftTokenHash, gift } = await seedGift();

    expect(gift.giftTokenHash).toBe(giftTokenHash);
    expect(gift.giftTokenHash).not.toBe(giftToken);
    expect(gift.cardId).toBe(42);
    expect(gift.senderName).toBe("Nova");
    expect(gift.lang).toBe("zh");
    expect(gift.status).toBe("pending");
    expect(gift.claimedAt).toBeNull();

    const ttl = Date.parse(gift.expiresAt) - Date.parse(gift.createdAt);
    expect(Math.round(ttl / DAY_MS)).toBe(14);
  });

  it("allows an anonymous sender", async () => {
    const { gift } = await seedGift({ senderName: null });
    expect(gift.senderName).toBeNull();
  });
});

describe("findCardGiftByHash", () => {
  it("returns null for an unknown hash", async () => {
    expect(await findCardGiftByHash(sha256Hex(generateToken()))).toBeNull();
  });

  it("GET semantics never leak cardId or rarity", async () => {
    const { giftToken } = await seedGift();

    const res = await getGift(new Request(`http://localhost/api/gifts/${giftToken}`), {
      params: Promise.resolve({ giftToken }),
    });
    expect(res.status).toBe(200);

    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toEqual({ valid: true, status: "pending", senderName: "Nova", lang: "zh" });
    expect(body).not.toHaveProperty("cardId");
    expect(body).not.toHaveProperty("rarity");
    expect(body).not.toHaveProperty("cardSeed");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
  });

  it("returns 404 { valid: false } for an unknown token", async () => {
    const giftToken = generateToken();
    const res = await getGift(new Request(`http://localhost/api/gifts/${giftToken}`), {
      params: Promise.resolve({ giftToken }),
    });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ valid: false });
  });
});

describe("claimCardGiftAtomic", () => {
  it("claims once, then reports already_claimed", async () => {
    const { giftTokenHash } = await seedGift();

    const first = await claimCardGiftAtomic(giftTokenHash);
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.gift.status).toBe("claimed");
      expect(first.gift.claimedAt).not.toBeNull();
      expect(first.gift.cardId).toBe(42);
    }

    const second = await claimCardGiftAtomic(giftTokenHash);
    expect(second).toEqual({ ok: false, reason: "already_claimed" });

    const stored = await findCardGiftByHash(giftTokenHash);
    expect(stored?.status).toBe("claimed");
  });

  it("lets exactly one of two concurrent claims win", async () => {
    const { giftTokenHash } = await seedGift();

    const results = await Promise.all([
      claimCardGiftAtomic(giftTokenHash),
      claimCardGiftAtomic(giftTokenHash),
    ]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(
      results.filter((result) => !result.ok && result.reason === "already_claimed")
    ).toHaveLength(1);
  });

  it("refuses an expired gift and persists the expired status", async () => {
    const { giftTokenHash } = await seedGift({
      expiresAt: new Date(Date.now() - 1000).toISOString(),
    });

    expect(await claimCardGiftAtomic(giftTokenHash)).toEqual({
      ok: false,
      reason: "expired",
    });
    expect((await findCardGiftByHash(giftTokenHash))?.status).toBe("expired");
  });

  it("reports not_found for an unknown hash", async () => {
    expect(await claimCardGiftAtomic(sha256Hex(generateToken()))).toEqual({
      ok: false,
      reason: "not_found",
    });
  });
});

describe("POST /api/gifts/[giftToken]/claim", () => {
  it("returns the card seed on the first claim", async () => {
    const { giftToken } = await seedGift();

    const res = await claimGift(new Request(`http://localhost/api/gifts/${giftToken}/claim`, {
      method: "POST",
    }), { params: Promise.resolve({ giftToken }) });
    expect(res.status).toBe(200);

    const body = (await res.json()) as {
      ok: boolean;
      cardId: number;
      cardSeed: { cardId: number };
      senderName: string | null;
      lang: string;
    };
    expect(body.ok).toBe(true);
    expect(body.cardId).toBe(42);
    expect(body.cardSeed.cardId).toBe(42);
    expect(body.senderName).toBe("Nova");
    expect(body.lang).toBe("zh");
  });

  it("returns 409 without leaking cardId on a repeat claim", async () => {
    const { giftToken } = await seedGift();
    const context = { params: Promise.resolve({ giftToken }) };

    await claimGift(
      new Request(`http://localhost/api/gifts/${giftToken}/claim`, { method: "POST" }),
      context
    );
    const res = await claimGift(
      new Request(`http://localhost/api/gifts/${giftToken}/claim`, { method: "POST" }),
      context
    );

    expect(res.status).toBe(409);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toEqual({ ok: false, error: "already_claimed" });
    expect(body).not.toHaveProperty("cardId");
  });

  it("returns 404 gift_not_found for an unknown token", async () => {
    const giftToken = generateToken();
    const res = await claimGift(
      new Request(`http://localhost/api/gifts/${giftToken}/claim`, { method: "POST" }),
      { params: Promise.resolve({ giftToken }) }
    );
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ ok: false, error: "gift_not_found" });
  });

  it("allows same-claimer idempotent recovery on dropped response while blocking other claimers", async () => {
    const giftToken = generateToken();
    await createCardGift({
      giftTokenHash: sha256Hex(giftToken),
      cardId: 88,
      senderName: "Alice",
      lang: "zh",
    });
    const context = { params: Promise.resolve({ giftToken }) };
    const claimerA = "aaaa1111bbbb2222cccc3333dddd4444";
    const claimerB = "99998888777766665555444433332222";

    const first = await claimGift(
      new Request(`http://localhost/api/gifts/${giftToken}/claim`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ claimerKey: claimerA }),
      }),
      context
    );
    expect(first.status).toBe(200);

    // Same claimer retries after dropped response -> recovers card idempotently
    const retrySame = await claimGift(
      new Request(`http://localhost/api/gifts/${giftToken}/claim`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ claimerKey: claimerA }),
      }),
      context
    );
    expect(retrySame.status).toBe(200);
    const retryBody = (await retrySame.json()) as { ok: boolean; cardId: number };
    expect(retryBody.ok).toBe(true);
    expect(retryBody.cardId).toBe(88);

    // Different claimer -> strictly blocked 409 without leaking cardId
    const other = await claimGift(
      new Request(`http://localhost/api/gifts/${giftToken}/claim`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ claimerKey: claimerB }),
      }),
      context
    );
    expect(other.status).toBe(409);
    const otherBody = (await other.json()) as Record<string, unknown>;
    expect(otherBody).toEqual({ ok: false, error: "already_claimed" });
    expect(otherBody).not.toHaveProperty("cardId");
  });
});
