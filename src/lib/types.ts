export type Lang = "en" | "zh";

export type VibeTag =
  | "cozy_home"
  | "food_treat"
  | "tech_desk"
  | "play_craft"
  | "out_exp";

export type ExcludeFlag =
  | "no_exclude"
  | "no_clutter"
  | "no_scent"
  | "no_sweet"
  | "no_wearable"
  | "no_generic_gc";

export type DeliveryPref =
  | "prefer_instant"
  | "prefer_experience"
  | "prefer_physical"
  | "any_good";

export type ChaosTrait =
  | "last_minute"
  | "meme_lord"
  | "cozy_gremlin"
  | "santa_boss";

export type Rarity = "N" | "SR" | "SSR" | "UR" | "NAUGHTY";

export type CharId =
  | "cocoa"
  | "rgb"
  | "naughty"
  | "ninja"
  | "yeti"
  | "fox"
  | "penguin"
  | "boss";

export interface RecipientAnswers {
  vibes: VibeTag[];
  excludes: ExcludeFlag[];
  deliveryPref: DeliveryPref;
  chaosTrait: ChaosTrait;
}

export interface CardSeed {
  cardId: number; // 1..100 unique card in CARD_DEX
  charId: CharId;
  rarity: Rarity;
  cardNo: string;
  quoteIdx: 0 | 1;
  stats: {
    warm: number; // 1..8
    chaos: number; // 1..8
    taste: number; // 1..8
    luck: number; // 1..8
  };
}

export interface RecentRareDrop {
  cardId: number;
  rarity: "SSR" | "UR" | "NAUGHTY";
  mode: "single" | "five";
  at: string;
}

export interface DailyAnalyticsSummary {
  date: string; // YYYY-MM-DD (UTC+8)
  pv: number;
  uv: number;
  cards: number;
  quizzes: number;
}

export interface AnalyticsSnapshot {
  totalPageViews: number;
  uniqueVisitorsTotal: number;
  todayDate: string;
  todayPageViews: number;
  todayUniqueVisitors: number;
  singleDraws: number;
  fiveDraws: number;
  totalCardsDrawn: number;
  rarityCounts: Record<Rarity, number>;
  quizCompleted: number;
  mbtiCounts: Record<string, number>;
  recentRareDrops: RecentRareDrop[];
  daily: DailyAnalyticsSummary[];
}

export interface LiveMetricsResponse {
  giftsCreated: number;
  giftsClaimed: number;
  giftsPending: number;
  updatedAt: string;
  analytics: AnalyticsSnapshot;
}
