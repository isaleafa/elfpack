import { NextResponse } from "next/server";
import { dexCardToSeed, getDexCardById } from "@/lib/cardDex";
import { claimCardGiftAtomic } from "@/lib/giftStorage";
import { PRIVATE_RESULT_HEADERS, sha256Hex } from "@/lib/security";
import type { CardSeed, Lang } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ClaimResponse {
  ok: boolean;
  cardId?: number;
  cardSeed?: CardSeed;
  senderName?: string | null;
  lang?: Lang;
  error?: string;
}

/** Single-use claim with same-claimer idempotency on dropped network responses. */
export async function POST(
  request: Request,
  context: { params: Promise<{ giftToken: string }> }
): Promise<NextResponse> {
  const { giftToken } = await context.params;
  if (typeof giftToken !== "string" || giftToken.length < 20 || giftToken.length > 200) {
    return NextResponse.json(
      { error: "invalid_token" },
      { status: 400, headers: PRIVATE_RESULT_HEADERS }
    );
  }

  let claimerKeyHash: string | null = null;
  try {
    const body = (await request.json()) as { claimerKey?: unknown } | null;
    if (
      body &&
      typeof body.claimerKey === "string" &&
      body.claimerKey.trim().length >= 16 &&
      body.claimerKey.trim().length <= 128
    ) {
      claimerKeyHash = sha256Hex(body.claimerKey.trim());
    }
  } catch {
    // empty or non-JSON body is allowed for backward compatibility
  }

  const result = await claimCardGiftAtomic(sha256Hex(giftToken), claimerKeyHash);
  if (!result.ok) {
    if (result.reason === "not_found") {
      const body: ClaimResponse = { ok: false, error: "gift_not_found" };
      return NextResponse.json(body, { status: 404, headers: PRIVATE_RESULT_HEADERS });
    }
    const body: ClaimResponse = { ok: false, error: result.reason };
    return NextResponse.json(body, { status: 409, headers: PRIVATE_RESULT_HEADERS });
  }

  const gift = result.gift;
  const body: ClaimResponse = {
    ok: true,
    cardId: gift.cardId,
    cardSeed: dexCardToSeed(getDexCardById(gift.cardId)),
    senderName: gift.senderName,
    lang: gift.lang,
  };
  return NextResponse.json(body, { status: 200, headers: PRIVATE_RESULT_HEADERS });
}
