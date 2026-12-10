import { NextRequest } from "next/server";
import { renderCardPngResponse } from "@/lib/cardPngRenderer";
import type { Lang } from "@/lib/types";

export const runtime = "nodejs";

const SLUG_RE = /^(\d{1,3})-(zh|en)(?:-v[\w.-]+)?\.png$/i;

/**
 * `.png` extension alias (e.g. `/api/card-png/039-zh-v5.png`) so Cloudflare CDN
 * caches rendered cards automatically at the global edge with zero dashboard rules.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const match = SLUG_RE.exec(filename);
  if (!match) {
    return new Response("Not Found", { status: 404 });
  }
  const cardId = Number(match[1]);
  const lang: Lang = match[2]!.toLowerCase() === "zh" ? "zh" : "en";
  return renderCardPngResponse(cardId, lang);
}
