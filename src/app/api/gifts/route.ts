import { NextResponse } from "next/server";
import { z } from "zod";
import { createCardGift } from "@/lib/giftStorage";
import { PRIVATE_RESULT_HEADERS, checkRateLimit, generateToken, sha256Hex } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GIFT_TTL_MS = 14 * 24 * 60 * 60 * 1000;
function parsePositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}
const RATE_LIMIT = {
  limit: parsePositiveIntEnv("ELFPACK_GIFT_IP_HOURLY_LIMIT", 60),
  windowMs: 60 * 60 * 1000,
};
const GLOBAL_RATE_LIMIT = {
  limit: parsePositiveIntEnv("ELFPACK_GIFT_GLOBAL_HOURLY_LIMIT", 20_000),
  windowMs: 60 * 60 * 1000,
};

const createGiftSchema = z
  .object({
    cardId: z.number().int().min(1).max(100),
    senderName: z.string().trim().min(1).max(24).optional(),
    lang: z.enum(["en", "zh"]),
  })
  .strict();

function clientIp(request: Request): string {
  const platformIp =
    request.headers.get("x-vercel-forwarded-for") ??
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-real-ip");
  if (platformIp && platformIp.trim().length > 0) {
    return platformIp.split(",")[0]!.trim();
  }
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1]!;
  }
  return "direct";
}

export async function POST(request: Request): Promise<NextResponse> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_json" },
      { status: 400, headers: PRIVATE_RESULT_HEADERS }
    );
  }

  const parsed = createGiftSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_input", issues: parsed.error.issues.map((issue) => issue.message) },
      { status: 400, headers: PRIVATE_RESULT_HEADERS }
    );
  }

  const globalRate = checkRateLimit("gift:global", GLOBAL_RATE_LIMIT);
  const rate = checkRateLimit(`gift:${clientIp(request)}`, RATE_LIMIT);
  if (!globalRate.allowed || !rate.allowed) {
    const retryAfterMs = !globalRate.allowed ? globalRate.retryAfterMs : rate.retryAfterMs;
    return NextResponse.json(
      { error: "rate_limited", retryAfterMs },
      {
        status: 429,
        headers: {
          ...PRIVATE_RESULT_HEADERS,
          "Retry-After": String(Math.ceil(retryAfterMs / 1000)),
        },
      }
    );
  }

  const giftToken = generateToken();
  const expiresAt = new Date(Date.now() + GIFT_TTL_MS).toISOString();

  const gift = await createCardGift({
    giftTokenHash: sha256Hex(giftToken),
    cardId: parsed.data.cardId,
    senderName: parsed.data.senderName ?? null,
    lang: parsed.data.lang,
    expiresAt,
  });

  // The plaintext token is returned exactly once; only its digest is stored.
  return NextResponse.json(
    { giftToken, cardId: gift.cardId, expiresAt: gift.expiresAt },
    { status: 200, headers: PRIVATE_RESULT_HEADERS }
  );
}
