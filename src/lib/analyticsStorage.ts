import { promises as fs } from "node:fs";
import path from "node:path";
import { sha256Hex } from "@/lib/security";
import type {
  AnalyticsSnapshot,
  DailyAnalyticsSummary,
  Rarity,
  RecentRareDrop,
} from "@/lib/types";

interface DailyBucketDisk {
  pv: number;
  uvHashes: string[];
  cards: number;
  quizzes: number;
}

interface AnalyticsDiskFormat {
  version: 1;
  totalPageViews: number;
  visitorHashes: string[];
  singleDraws: number;
  fiveDraws: number;
  totalCardsDrawn: number;
  rarityCounts: Record<Rarity, number>;
  quizCompleted: number;
  mbtiCounts: Record<string, number>;
  recentRareDrops: RecentRareDrop[];
  daily: Record<string, DailyBucketDisk>;
}

interface DailyBucketMem {
  pv: number;
  uvSet: Set<string>;
  cards: number;
  quizzes: number;
}

interface AnalyticsState {
  filePath: string;
  totalPageViews: number;
  visitorSet: Set<string>;
  singleDraws: number;
  fiveDraws: number;
  totalCardsDrawn: number;
  rarityCounts: Record<Rarity, number>;
  quizCompleted: number;
  mbtiCounts: Record<string, number>;
  recentRareDrops: RecentRareDrop[];
  daily: Record<string, DailyBucketMem>;
  dirty: boolean;
}

export type TrackEventInput =
  | { type: "pageview"; path: string; vid: string }
  | { type: "draw_single"; cardId: number; rarity: Rarity; vid: string }
  | { type: "draw_five"; cards: { cardId: number; rarity: Rarity }[]; vid: string }
  | { type: "quiz_complete"; mbtiCode: string; vid: string };

const MAX_TOTAL_UV_HASHES = 50_000;
const MAX_DAILY_UV_HASHES = 20_000;
const MAX_DAILY_DAYS = 30;
const MAX_RECENT_RARE_DROPS = 15;
const FLUSH_DEBOUNCE_MS = 2500;

let memState: AnalyticsState | null = null;
let loadPromise: Promise<AnalyticsState> | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();

function dataDir(): string {
  return process.env.ELFPACK_DATA_DIR ?? path.join(process.cwd(), ".local-data");
}

function analyticsFile(): string {
  return path.join(dataDir(), "analytics.json");
}

/** YYYY-MM-DD in Asia/Shanghai (UTC+8) so daily counts align with Chinese users. */
export function getBeijingDateString(nowMs: number = Date.now()): string {
  const bj = new Date(nowMs + 8 * 60 * 60 * 1000);
  const y = bj.getUTCFullYear();
  const m = String(bj.getUTCMonth() + 1).padStart(2, "0");
  const d = String(bj.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function hashVisitor(vid: string): string {
  return sha256Hex(`elfpack-uv:${vid}`).slice(0, 14);
}

function createEmptyState(filePath: string): AnalyticsState {
  return {
    filePath,
    totalPageViews: 0,
    visitorSet: new Set(),
    singleDraws: 0,
    fiveDraws: 0,
    totalCardsDrawn: 0,
    rarityCounts: { N: 0, SR: 0, SSR: 0, UR: 0, NAUGHTY: 0 },
    quizCompleted: 0,
    mbtiCounts: {},
    recentRareDrops: [],
    daily: {},
    dirty: false,
  };
}

function hydrateFromDisk(filePath: string, raw: Partial<AnalyticsDiskFormat>): AnalyticsState {
  const s = createEmptyState(filePath);
  s.totalPageViews = Number(raw.totalPageViews) || 0;
  if (Array.isArray(raw.visitorHashes)) {
    for (const h of raw.visitorHashes.slice(-MAX_TOTAL_UV_HASHES)) {
      if (typeof h === "string") s.visitorSet.add(h);
    }
  }
  s.singleDraws = Number(raw.singleDraws) || 0;
  s.fiveDraws = Number(raw.fiveDraws) || 0;
  s.totalCardsDrawn = Number(raw.totalCardsDrawn) || 0;
  if (raw.rarityCounts && typeof raw.rarityCounts === "object") {
    for (const k of ["N", "SR", "SSR", "UR", "NAUGHTY"] as Rarity[]) {
      s.rarityCounts[k] = Number(raw.rarityCounts[k]) || 0;
    }
  }
  s.quizCompleted = Number(raw.quizCompleted) || 0;
  if (raw.mbtiCounts && typeof raw.mbtiCounts === "object") {
    for (const [k, v] of Object.entries(raw.mbtiCounts)) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) s.mbtiCounts[k] = n;
    }
  }
  if (Array.isArray(raw.recentRareDrops)) {
    s.recentRareDrops = raw.recentRareDrops.slice(0, MAX_RECENT_RARE_DROPS);
  }
  if (raw.daily && typeof raw.daily === "object") {
    for (const [date, b] of Object.entries(raw.daily)) {
      if (!b || typeof b !== "object") continue;
      const uvSet = new Set<string>();
      if (Array.isArray(b.uvHashes)) {
        for (const h of b.uvHashes.slice(-MAX_DAILY_UV_HASHES)) {
          if (typeof h === "string") uvSet.add(h);
        }
      }
      s.daily[date] = {
        pv: Number(b.pv) || 0,
        uvSet,
        cards: Number(b.cards) || 0,
        quizzes: Number(b.quizzes) || 0,
      };
    }
  }
  return s;
}

async function ensureState(): Promise<AnalyticsState> {
  const filePath = analyticsFile();
  if (memState && memState.filePath === filePath) return memState;
  if (loadPromise) {
    const loaded = await loadPromise;
    if (loaded.filePath === filePath) return loaded;
  }

  loadPromise = (async () => {
    try {
      const raw = await fs.readFile(filePath, "utf8");
      const parsed = JSON.parse(raw) as Partial<AnalyticsDiskFormat>;
      memState = hydrateFromDisk(filePath, parsed);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        memState = createEmptyState(filePath);
      } else {
        // Corrupt file fallback: start fresh rather than crashing site
        memState = createEmptyState(filePath);
      }
    } finally {
      loadPromise = null;
    }
    return memState!;
  })();

  return loadPromise;
}

function getOrCreateDailyBucket(state: AnalyticsState, date: string): DailyBucketMem {
  let b = state.daily[date];
  if (!b) {
    b = { pv: 0, uvSet: new Set(), cards: 0, quizzes: 0 };
    state.daily[date] = b;
    // Prune oldest days beyond retention window
    const keys = Object.keys(state.daily).sort();
    while (keys.length > MAX_DAILY_DAYS) {
      const oldest = keys.shift();
      if (oldest) delete state.daily[oldest];
    }
  }
  return b;
}

function recordVisitor(state: AnalyticsState, bucket: DailyBucketMem, vid: string): void {
  const vh = hashVisitor(vid);
  if (state.visitorSet.size < MAX_TOTAL_UV_HASHES) {
    state.visitorSet.add(vh);
  }
  if (bucket.uvSet.size < MAX_DAILY_UV_HASHES) {
    bucket.uvSet.add(vh);
  }
}

function serializeState(state: AnalyticsState): AnalyticsDiskFormat {
  const daily: Record<string, DailyBucketDisk> = {};
  for (const [date, b] of Object.entries(state.daily)) {
    daily[date] = {
      pv: b.pv,
      uvHashes: Array.from(b.uvSet),
      cards: b.cards,
      quizzes: b.quizzes,
    };
  }
  return {
    version: 1,
    totalPageViews: state.totalPageViews,
    visitorHashes: Array.from(state.visitorSet),
    singleDraws: state.singleDraws,
    fiveDraws: state.fiveDraws,
    totalCardsDrawn: state.totalCardsDrawn,
    rarityCounts: { ...state.rarityCounts },
    quizCompleted: state.quizCompleted,
    mbtiCounts: { ...state.mbtiCounts },
    recentRareDrops: state.recentRareDrops.slice(0, MAX_RECENT_RARE_DROPS),
    daily,
  };
}

function scheduleFlush(): void {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushAnalyticsToDisk().catch(() => {});
  }, FLUSH_DEBOUNCE_MS);
  if (typeof flushTimer.unref === "function") {
    flushTimer.unref();
  }
}

export async function flushAnalyticsToDisk(): Promise<void> {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  const state = memState;
  if (!state || !state.dirty) return;
  state.dirty = false;
  const payload = JSON.stringify(serializeState(state));
  const targetFile = state.filePath;
  const targetDir = path.dirname(targetFile);

  const task = async () => {
    try {
      await fs.mkdir(targetDir, { recursive: true });
      const tmpPath = path.join(
        targetDir,
        `.analytics.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`
      );
      await fs.writeFile(tmpPath, payload, "utf8");
      await fs.rename(tmpPath, targetFile);
    } catch (err) {
      if (memState === state) {
        state.dirty = true;
        scheduleFlush();
      }
      throw err;
    }
  };

  writeQueue = writeQueue.then(task, task);
  await writeQueue;
}

export async function recordAnalyticsEvent(
  event: TrackEventInput,
  nowMs: number = Date.now()
): Promise<void> {
  const state = await ensureState();
  const date = getBeijingDateString(nowMs);
  const bucket = getOrCreateDailyBucket(state, date);
  recordVisitor(state, bucket, event.vid);
  const isoNow = new Date(nowMs).toISOString();

  if (event.type === "pageview") {
    state.totalPageViews += 1;
    bucket.pv += 1;
  } else if (event.type === "draw_single") {
    state.singleDraws += 1;
    state.totalCardsDrawn += 1;
    bucket.cards += 1;
    state.rarityCounts[event.rarity] = (state.rarityCounts[event.rarity] ?? 0) + 1;
    if (event.rarity === "SSR" || event.rarity === "UR" || event.rarity === "NAUGHTY") {
      state.recentRareDrops.unshift({
        cardId: event.cardId,
        rarity: event.rarity,
        mode: "single",
        at: isoNow,
      });
      if (state.recentRareDrops.length > MAX_RECENT_RARE_DROPS) {
        state.recentRareDrops.length = MAX_RECENT_RARE_DROPS;
      }
    }
  } else if (event.type === "draw_five") {
    state.fiveDraws += 1;
    state.totalCardsDrawn += event.cards.length;
    bucket.cards += event.cards.length;
    for (const c of event.cards) {
      state.rarityCounts[c.rarity] = (state.rarityCounts[c.rarity] ?? 0) + 1;
      if (c.rarity === "SSR" || c.rarity === "UR" || c.rarity === "NAUGHTY") {
        state.recentRareDrops.unshift({
          cardId: c.cardId,
          rarity: c.rarity,
          mode: "five",
          at: isoNow,
        });
      }
    }
    if (state.recentRareDrops.length > MAX_RECENT_RARE_DROPS) {
      state.recentRareDrops.length = MAX_RECENT_RARE_DROPS;
    }
  } else if (event.type === "quiz_complete") {
    state.quizCompleted += 1;
    bucket.quizzes += 1;
    const code = event.mbtiCode.toUpperCase();
    state.mbtiCounts[code] = (state.mbtiCounts[code] ?? 0) + 1;
  }

  state.dirty = true;
  scheduleFlush();
}

export async function getAnalyticsSnapshot(nowMs: number = Date.now()): Promise<AnalyticsSnapshot> {
  const state = await ensureState();
  const todayDate = getBeijingDateString(nowMs);
  const todayBucket = state.daily[todayDate];

  const daily: DailyAnalyticsSummary[] = Object.keys(state.daily)
    .sort()
    .slice(-14)
    .reverse()
    .map((date) => {
      const b = state.daily[date]!;
      return {
        date,
        pv: b.pv,
        uv: b.uvSet.size,
        cards: b.cards,
        quizzes: b.quizzes,
      };
    });

  return {
    totalPageViews: state.totalPageViews,
    uniqueVisitorsTotal: state.visitorSet.size,
    todayDate,
    todayPageViews: todayBucket?.pv ?? 0,
    todayUniqueVisitors: todayBucket?.uvSet.size ?? 0,
    singleDraws: state.singleDraws,
    fiveDraws: state.fiveDraws,
    totalCardsDrawn: state.totalCardsDrawn,
    rarityCounts: { ...state.rarityCounts },
    quizCompleted: state.quizCompleted,
    mbtiCounts: { ...state.mbtiCounts },
    recentRareDrops: [...state.recentRareDrops],
    daily,
  };
}

/** Test helper: reset in-memory state cleanly between test cases. */
export function resetAnalyticsMemoryForTests(): void {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  memState = null;
  loadPromise = null;
}
