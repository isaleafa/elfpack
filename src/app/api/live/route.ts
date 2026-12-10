import { NextResponse } from "next/server";
import { getGiftLiveMetrics } from "@/lib/giftStorage";
import { getAnalyticsSnapshot } from "@/lib/analyticsStorage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const [gifts, analytics] = await Promise.all([
    getGiftLiveMetrics(),
    getAnalyticsSnapshot(),
  ]);
  return NextResponse.json(
    {
      ...gifts,
      analytics,
    },
    {
      headers: { "Cache-Control": "no-store" },
    }
  );
}
