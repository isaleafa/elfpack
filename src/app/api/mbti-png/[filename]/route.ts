import { NextRequest } from "next/server";
import { renderMbtiPngResponse } from "@/lib/mbtiPngRenderer";
import type { Lang } from "@/lib/types";

export const runtime = "nodejs";

// Example: /api/mbti-png/CWEG-zh-76-76-76-76-v5.png
const SLUG_RE = /^([A-Z]{4})-(zh|en)-(\d{1,3})-(\d{1,3})-(\d{1,3})-(\d{1,3})(?:-v[\w.-]+)?\.png$/i;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const match = SLUG_RE.exec(filename);
  if (!match) {
    return new Response("Not Found", { status: 404 });
  }
  const lang: Lang = match[2]!.toLowerCase() === "zh" ? "zh" : "en";
  return renderMbtiPngResponse({
    code: match[1]!.toUpperCase(),
    lang,
    cp: Number(match[3]),
    wk: Number(match[4]),
    el: Number(match[5]),
    gm: Number(match[6]),
  });
}
