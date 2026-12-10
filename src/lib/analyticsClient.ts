import type { CardSeed, Rarity } from "@/lib/types";

const VID_KEY = "elfpack_anon_vid_v1";

function getAnonymousVisitorId(): string {
  if (typeof window === "undefined") return "ssr";
  try {
    const existing = window.localStorage.getItem(VID_KEY);
    if (existing && existing.length >= 8 && existing.length <= 64) {
      return existing;
    }
    let id = "";
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      const bytes = new Uint8Array(12);
      crypto.getRandomValues(bytes);
      id = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    } else {
      id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    }
    window.localStorage.setItem(VID_KEY, id);
    return id;
  } catch {
    return "anon-ephemeral";
  }
}

function sendBeaconEvent(payload: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  try {
    const body = JSON.stringify({ ...payload, vid: getAnonymousVisitorId() });
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/track", blob)) return;
    }
    void fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Silent best-effort analytics; never interrupt gameplay
  }
}

export function trackPageView(pathname: string): void {
  // Skip dashboard itself so checking stats does not inflate user counts
  if (!pathname || pathname.startsWith("/live")) return;
  const normalized = pathname.startsWith("/gift/") ? "/gift" : pathname.slice(0, 48);
  sendBeaconEvent({ type: "pageview", path: normalized });
}

export function trackSingleDraw(cardId: number, rarity: Rarity): void {
  sendBeaconEvent({ type: "draw_single", cardId, rarity });
}

export function trackFiveDraw(seeds: CardSeed[]): void {
  if (!seeds || seeds.length !== 5) return;
  sendBeaconEvent({
    type: "draw_five",
    cards: seeds.map((s) => ({ cardId: s.cardId, rarity: s.rarity })),
  });
}

export function trackQuizComplete(mbtiCode: string): void {
  sendBeaconEvent({ type: "quiz_complete", mbtiCode });
}
