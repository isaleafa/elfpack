import { NextRequest } from "next/server";
import { renderCardPngResponse } from "@/lib/cardPngRenderer";
import type { Lang } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const lang: Lang = sp.get("lang") === "zh" ? "zh" : "en";
  const rawId = Number(sp.get("cardId"));
  return renderCardPngResponse(rawId, lang);
}
