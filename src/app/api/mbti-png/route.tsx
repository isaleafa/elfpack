import { NextRequest } from "next/server";
import { renderMbtiPngResponse } from "@/lib/mbtiPngRenderer";
import type { Lang } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const lang: Lang = sp.get("lang") === "zh" ? "zh" : "en";
  return renderMbtiPngResponse({
    code: sp.get("code"),
    lang,
    cp: sp.get("cp"),
    wk: sp.get("wk"),
    el: sp.get("el"),
    gm: sp.get("gm"),
  });
}
