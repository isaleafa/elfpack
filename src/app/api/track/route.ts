import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAnalyticsEvent } from "@/lib/analyticsStorage";
import { getDexCardById } from "@/lib/cardDex";
import { checkRateLimit } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const raritySchema = z.enum(["N", "SR", "SSR", "UR", "NAUGHTY"]);
const vidSchema = z.string().trim().min(4).max(64);

const trackSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("pageview"),
    path: z.string().trim().min(1).max(64),
    vid: vidSchema,
  }),
  z.object({
    type: z.literal("draw_single"),
    cardId: z.number().int().min(1).max(100),
    rarity: raritySchema,
    vid: vidSchema,
  }),
  z.object({
    type: z.literal("draw_five"),
    cards: z
      .array(
        z.object({
          cardId: z.number().int().min(1).max(100),
          rarity: raritySchema,
        })
      )
      .length(5),
    vid: vidSchema,
  }),
  z.object({
    type: z.literal("quiz_complete"),
    mbtiCode: z.string().trim().regex(/^[A-Za-z]{4}$/),
    vid: vidSchema,
  }),
]);

function clientIp(request: Request): string {
  const ip =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for");
  if (ip && ip.trim().length > 0) return ip.split(",")[0]!.trim();
  return "direct";
}

export async function POST(request: Request): Promise<NextResponse> {
  const rate = checkRateLimit(`track:${clientIp(request)}`, {
    limit: 300,
    windowMs: 60 * 1000,
  });
  if (!rate.allowed) {
    return new NextResponse(null, { status: 204 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const parsed = trackSchema.safeParse(body);
  if (!parsed.success) {
    return new NextResponse(null, { status: 400 });
  }

  const normalized =
    parsed.data.type === "draw_single"
      ? {
          ...parsed.data,
          rarity: getDexCardById(parsed.data.cardId).rarity,
        }
      : parsed.data.type === "draw_five"
        ? {
            ...parsed.data,
            cards: parsed.data.cards.map((card) => ({
              cardId: card.cardId,
              rarity: getDexCardById(card.cardId).rarity,
            })),
          }
        : parsed.data;

  await recordAnalyticsEvent(normalized);
  return new NextResponse(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
}
