import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { and, eq, gt, lte } from "drizzle-orm";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { cardGifts, type CardGiftRow } from "./db/schema";
import type { Lang } from "./types";

/**
 * Duplicate-card gifting store.
 *
 * Same dual-backend design as `storage.ts`: Neon Postgres when DATABASE_URL is
 * set, otherwise a serially-locked local JSON file with atomic rename.
 * The gift token itself never lands here — only its SHA-256 digest.
 */

export type CardGiftStatus = "pending" | "claimed" | "expired";

export interface CardGiftRecord {
  id: string;
  giftTokenHash: string;
  cardId: number;
  senderName: string | null;
  lang: Lang;
  status: CardGiftStatus;
  createdAt: string;
  claimedAt: string | null;
  claimedByHash?: string | null;
  expiresAt: string;
}

export interface CreateCardGiftInput {
  giftTokenHash: string;
  cardId: number;
  senderName?: string | null;
  lang: Lang;
  /** Defaults to createdAt + 14 days. */
  expiresAt?: string | Date;
}

export type ClaimCardGiftResult =
  | { ok: true; gift: CardGiftRecord }
  | { ok: false; reason: "not_found" | "already_claimed" | "expired" };

const DEFAULT_TTL_MS = 14 * 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function nowIso(): string {
  return new Date().toISOString();
}

function toIso(value: string | Date): string {
  return typeof value === "string" ? value : value.toISOString();
}

function isExpired(record: CardGiftRecord, now: number = Date.now()): boolean {
  if (record.status !== "pending") return false;
  const expiresAt = Date.parse(record.expiresAt);
  return Number.isFinite(expiresAt) && expiresAt <= now;
}

function useDatabase(): boolean {
  const url = process.env.DATABASE_URL;
  return typeof url === "string" && url.trim().length > 0;
}

let dbCache: { url: string; db: NeonHttpDatabase } | null = null;
let giftSchemaReadyForUrl: { url: string; promise: Promise<void> } | null = null;

function getDb(): NeonHttpDatabase {
  const url = process.env.DATABASE_URL!.trim();
  if (!dbCache || dbCache.url !== url) {
    dbCache = { url, db: drizzle(neon(url)) };
  }
  return dbCache.db;
}

/** Idempotent DDL so a fresh Neon database works before the first query (cached per URL). */
async function ensureGiftSchema(): Promise<void> {
  if (!useDatabase()) return;
  const url = process.env.DATABASE_URL!.trim();
  if (!giftSchemaReadyForUrl || giftSchemaReadyForUrl.url !== url) {
    const sql = neon(url);
    const promise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS card_gifts (
          id text PRIMARY KEY,
          gift_token_hash text NOT NULL,
          card_id integer NOT NULL,
          sender_name text,
          lang text NOT NULL,
          status text NOT NULL DEFAULT 'pending',
          created_at text NOT NULL,
          claimed_at text,
          claimed_by_hash text,
          expires_at text NOT NULL
        )
      `;
      await sql`ALTER TABLE card_gifts ADD COLUMN IF NOT EXISTS claimed_by_hash text`;
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS card_gifts_token_hash_uidx ON card_gifts (gift_token_hash)`;
      await sql`CREATE INDEX IF NOT EXISTS card_gifts_status_idx ON card_gifts (status)`;
    })().catch((err) => {
      // Clear cached failed promise so a transient startup glitch can retry
      if (giftSchemaReadyForUrl?.url === url) giftSchemaReadyForUrl = null;
      throw err;
    });
    giftSchemaReadyForUrl = { url, promise };
  }
  await giftSchemaReadyForUrl.promise;
}

function rowToRecord(row: CardGiftRow): CardGiftRecord {
  return {
    id: row.id,
    giftTokenHash: row.giftTokenHash,
    cardId: row.cardId,
    senderName: row.senderName ?? null,
    lang: row.lang as Lang,
    status: row.status as CardGiftStatus,
    createdAt: row.createdAt,
    claimedAt: row.claimedAt ?? null,
    claimedByHash: row.claimedByHash ?? null,
    expiresAt: row.expiresAt,
  };
}

// ---------------------------------------------------------------------------
// Local JSON store (.local-data/gifts.json) — serially locked, atomic rename
// ---------------------------------------------------------------------------

function dataDir(): string {
  return process.env.ELFPACK_DATA_DIR ?? path.join(process.cwd(), ".local-data");
}

function dataFile(): string {
  return path.join(dataDir(), "gifts.json");
}

/** Process-wide serial queue so read-modify-write cycles never interleave. */
let localQueue: Promise<unknown> = Promise.resolve();

interface LocalGiftCache {
  filePath: string;
  records: CardGiftRecord[];
  byHash: Map<string, number>;
}
let localCache: LocalGiftCache | null = null;
const PRUNE_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

function withLocalLock<T>(task: () => Promise<T>): Promise<T> {
  const run = localQueue.then(task, task);
  localQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function rebuildLocalCache(filePath: string, records: CardGiftRecord[]): LocalGiftCache {
  const byHash = new Map<string, number>();
  for (let i = 0; i < records.length; i++) {
    byHash.set(records[i]!.giftTokenHash, i);
  }
  localCache = { filePath, records, byHash };
  return localCache;
}

async function loadLocalCache(): Promise<LocalGiftCache> {
  const filePath = dataFile();
  if (localCache && localCache.filePath === filePath) {
    return localCache;
  }
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed: unknown = JSON.parse(raw);
    const records = Array.isArray(parsed) ? (parsed as CardGiftRecord[]) : [];
    return rebuildLocalCache(filePath, records);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return rebuildLocalCache(filePath, []);
    }
    throw error;
  }
}

async function writeLocal(records: CardGiftRecord[]): Promise<void> {
  const now = Date.now();
  const pruned = records.filter((r) => {
    if (r.status === "pending") return true;
    const refTs = Date.parse(r.claimedAt ?? r.expiresAt ?? r.createdAt);
    return !Number.isFinite(refTs) || now - refTs < PRUNE_RETENTION_MS;
  });
  const dir = dataDir();
  const filePath = dataFile();
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = path.join(
    dir,
    `.gifts.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`
  );
  await fs.writeFile(tmpPath, JSON.stringify(pruned), "utf8");
  await fs.rename(tmpPath, filePath);
  rebuildLocalCache(filePath, pruned);
}

function buildNewRecord(input: CreateCardGiftInput): CardGiftRecord {
  return {
    id: randomUUID(),
    giftTokenHash: input.giftTokenHash,
    cardId: input.cardId,
    senderName: input.senderName ?? null,
    lang: input.lang,
    status: "pending",
    createdAt: nowIso(),
    claimedAt: null,
    expiresAt: toIso(input.expiresAt ?? new Date(Date.now() + DEFAULT_TTL_MS)),
  };
}

// ---------------------------------------------------------------------------
// Public storage API
// ---------------------------------------------------------------------------

export async function createCardGift(input: CreateCardGiftInput): Promise<CardGiftRecord> {
  if (useDatabase()) {
    await ensureGiftSchema();
    const record = buildNewRecord(input);
    const [row] = await getDb()
      .insert(cardGifts)
      .values({
        id: record.id,
        giftTokenHash: record.giftTokenHash,
        cardId: record.cardId,
        senderName: record.senderName,
        lang: record.lang,
        status: record.status,
        createdAt: record.createdAt,
        claimedAt: null,
        expiresAt: record.expiresAt,
      })
      .returning();
    if (!row) throw new Error("Failed to create card gift");
    return rowToRecord(row);
  }

  return withLocalLock(async () => {
    const cache = await loadLocalCache();
    const record = buildNewRecord(input);
    const next = [...cache.records, record];
    await writeLocal(next);
    return record;
  });
}

/**
 * Read path. Expiry is evaluated lazily: a `pending` gift past its deadline is
 * persisted as `expired` so it can never be claimed afterwards.
 */
export async function findCardGiftByHash(
  giftTokenHash: string
): Promise<CardGiftRecord | null> {
  if (useDatabase()) {
    await ensureGiftSchema();
    const db = getDb();
    const [row] = await db
      .select()
      .from(cardGifts)
      .where(eq(cardGifts.giftTokenHash, giftTokenHash))
      .limit(1);
    if (!row) return null;
    const record = rowToRecord(row);
    if (!isExpired(record)) return record;
    const now = nowIso();
    const [expiredRow] = await db
      .update(cardGifts)
      .set({ status: "expired" })
      .where(
        and(
          eq(cardGifts.giftTokenHash, giftTokenHash),
          eq(cardGifts.status, "pending"),
          lte(cardGifts.expiresAt, now)
        )
      )
      .returning();
    return expiredRow ? rowToRecord(expiredRow) : { ...record, status: "expired" };
  }

  return withLocalLock(async () => {
    const cache = await loadLocalCache();
    const index = cache.byHash.get(giftTokenHash);
    if (index === undefined) return null;
    const record = cache.records[index]!;
    if (!isExpired(record)) return record;
    const updated: CardGiftRecord = { ...record, status: "expired" };
    const next = [...cache.records];
    next[index] = updated;
    await writeLocal(next);
    return updated;
  });
}

/**
 * Single-use claim, strictly compare-and-set: only a `pending`, unexpired gift
 * flips to `claimed`. Two concurrent claims can never both succeed.
 * If the exact same claimer retries after a dropped network response (matching
 * `claimerKeyHash`), we return the already-claimed gift idempotently so the
 * recipient never loses their card.
 */
export async function claimCardGiftAtomic(
  giftTokenHash: string,
  claimerKeyHash?: string | null
): Promise<ClaimCardGiftResult> {
  const safeClaimerHash =
    typeof claimerKeyHash === "string" && claimerKeyHash.length >= 16 ? claimerKeyHash : null;

  if (useDatabase()) {
    await ensureGiftSchema();
    const db = getDb();
    const now = nowIso();
    const [row] = await db
      .update(cardGifts)
      .set({ status: "claimed", claimedAt: now, claimedByHash: safeClaimerHash })
      .where(
        and(
          eq(cardGifts.giftTokenHash, giftTokenHash),
          eq(cardGifts.status, "pending"),
          gt(cardGifts.expiresAt, now)
        )
      )
      .returning();
    if (row) return { ok: true, gift: rowToRecord(row) };

    const existing = await findCardGiftByHash(giftTokenHash);
    if (!existing) return { ok: false, reason: "not_found" };
    if (
      existing.status === "claimed" &&
      safeClaimerHash &&
      existing.claimedByHash &&
      existing.claimedByHash === safeClaimerHash
    ) {
      return { ok: true, gift: existing };
    }
    if (existing.status === "expired") return { ok: false, reason: "expired" };
    return { ok: false, reason: "already_claimed" };
  }

  return withLocalLock(async () => {
    const cache = await loadLocalCache();
    const index = cache.byHash.get(giftTokenHash);
    if (index === undefined) return { ok: false, reason: "not_found" };

    // Re-checked inside the lock: a claim or expiry that happened while queued wins.
    const record = cache.records[index]!;
    if (
      record.status === "claimed" &&
      safeClaimerHash &&
      record.claimedByHash &&
      record.claimedByHash === safeClaimerHash
    ) {
      return { ok: true, gift: record };
    }
    if (isExpired(record)) {
      const next = [...cache.records];
      next[index] = { ...record, status: "expired" };
      await writeLocal(next);
      return { ok: false, reason: "expired" };
    }
    if (record.status !== "pending") {
      return { ok: false, reason: "already_claimed" };
    }

    const updated: CardGiftRecord = {
      ...record,
      status: "claimed",
      claimedAt: nowIso(),
      claimedByHash: safeClaimerHash,
    };
    const next = [...cache.records];
    next[index] = updated;
    await writeLocal(next);
    return { ok: true, gift: updated };
  });
}

export async function getGiftLiveMetrics(): Promise<{
  giftsCreated: number;
  giftsClaimed: number;
  giftsPending: number;
  updatedAt: string;
}> {
  const now = Date.now();
  const rows: CardGiftRecord[] = useDatabase()
    ? (await (async () => {
        await ensureGiftSchema();
        return getDb().select().from(cardGifts);
      })()).map(rowToRecord)
    : (await loadLocalCache()).records;

  let giftsClaimed = 0;
  let giftsPending = 0;
  for (const r of rows) {
    if (r.status === "claimed") giftsClaimed += 1;
    else if (r.status === "pending" && !isExpired(r, now)) giftsPending += 1;
  }

  return {
    giftsCreated: rows.length,
    giftsClaimed,
    giftsPending,
    updatedAt: nowIso(),
  };
}
