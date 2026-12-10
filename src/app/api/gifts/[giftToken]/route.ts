import { NextResponse } from "next/server";
import { findCardGiftByHash } from "@/lib/giftStorage";
import { PRIVATE_RESULT_HEADERS, sha256Hex } from "@/lib/security";
import type { Lang } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface GiftLookupResponse {
  valid: boolean;
  status?: "pending" | "claimed" | "expired";
  senderName?: string | null;
  lang?: Lang;
}

/**
 * Recipient-side lookup before claiming.
 * Privacy red line: never expose cardId or rarity here — the reveal must stay a surprise.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ giftToken: string }> }
): Promise<NextResponse> {
  const { giftToken } = await context.params;
  if (typeof giftToken !== "string" || giftToken.length < 20 || giftToken.length > 200) {
    return NextResponse.json(
      { error: "invalid_token" },
      { status: 400, headers: PRIVATE_RESULT_HEADERS }
    );
  }

  const gift = await findCardGiftByHash(sha256Hex(giftToken));
  if (!gift) {
    const body: GiftLookupResponse = { valid: false };
    return NextResponse.json(body, { status: 404, headers: PRIVATE_RESULT_HEADERS });
  }

  const body: GiftLookupResponse = {
    valid: true,
    status: gift.status,
    senderName: gift.senderName,
    lang: gift.lang,
  };
  return NextResponse.json(body, { status: 200, headers: PRIVATE_RESULT_HEADERS });
}
