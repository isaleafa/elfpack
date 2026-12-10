// Local browser collection album (Dex) storage for all 100 ElfPack cards

export interface DexEntryRecord {
  cardId: number; // 1..100
  count: number;
  firstUnlockedAt: string;
  lastUnlockedAt: string;
  source: "solo" | "gift_pack";
}

export type DexStoreMap = Record<string, DexEntryRecord>;

const STORAGE_KEY = "elfpack_dex_v1";
const TEAR_GUIDE_SEEN_KEY = "elfpack_tear_hint_seen_v1";
export const DEX_UPDATED_EVENT = "elfpack-dex-updated";

export function hasSeenTearGuide(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(TEAR_GUIDE_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function markTearGuideSeen(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TEAR_GUIDE_SEEN_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

export function readDexStore(): DexStoreMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const out: DexStoreMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      const id = Number(k);
      if (!Number.isInteger(id) || id < 1 || id > 100) continue;
      if (v && typeof v === "object") {
        const rec = v as Partial<DexEntryRecord>;
        out[String(id)] = {
          cardId: id,
          count: typeof rec.count === "number" && rec.count > 0 ? Math.floor(rec.count) : 1,
          firstUnlockedAt: typeof rec.firstUnlockedAt === "string" ? rec.firstUnlockedAt : new Date().toISOString(),
          lastUnlockedAt: typeof rec.lastUnlockedAt === "string" ? rec.lastUnlockedAt : new Date().toISOString(),
          source: rec.source === "gift_pack" ? "gift_pack" : "solo",
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function unlockCardInDex(
  cardId: number,
  source: "solo" | "gift_pack" = "solo"
): { isNew: boolean; count: number; totalUnlocked: number; persisted: boolean } {
  const safeId = Math.max(1, Math.min(100, Math.round(cardId)));
  const store = readDexStore();
  const key = String(safeId);
  const now = new Date().toISOString();
  const existing = store[key];
  const isNew = !existing;

  store[key] = existing
    ? {
        ...existing,
        count: existing.count + 1,
        lastUnlockedAt: now,
      }
    : {
        cardId: safeId,
        count: 1,
        firstUnlockedAt: now,
        lastUnlockedAt: now,
        source,
      };

  let persisted = false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    persisted = true;
    window.dispatchEvent(new CustomEvent(DEX_UPDATED_EVENT, { detail: { cardId: safeId, isNew } }));
  } catch {
    persisted = false;
  }

  return {
    isNew,
    count: store[key].count,
    totalUnlocked: Object.keys(store).length,
    persisted,
  };
}

export function clearDexStore(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(DEX_UPDATED_EVENT, { detail: { cleared: true } }));
  } catch {
    // ignore storage errors
  }
}

/**
 * Consumes 1 spare duplicate copy (requires count >= 2 so the sender ALWAYS keeps at least x1 in their own Dex).
 */
export function consumeSpareCard(cardId: number): { ok: boolean; remaining: number } {
  if (typeof window === "undefined") return { ok: false, remaining: 0 };
  const store = readDexStore();
  const key = String(cardId);
  const existing = store[key];
  if (!existing || existing.count < 2) {
    return { ok: false, remaining: existing?.count ?? 0 };
  }
  store[key] = {
    ...existing,
    count: existing.count - 1,
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    window.dispatchEvent(new CustomEvent(DEX_UPDATED_EVENT, { detail: { cardId, gifted: true } }));
  } catch {
    return { ok: false, remaining: existing.count };
  }
  return { ok: true, remaining: store[key].count };
}

export function getTotalSpareCount(store: DexStoreMap): number {
  let spares = 0;
  for (const rec of Object.values(store)) {
    if (rec.count > 1) spares += rec.count - 1;
  }
  return spares;
}

export interface SentGiftReceipt {
  giftToken: string;
  cardId: number;
  createdAt: string;
}

const SENT_GIFTS_KEY = "elfpack_sent_gifts_v1";

export function readSentGifts(): SentGiftReceipt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SENT_GIFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SentGiftReceipt[]) : [];
  } catch {
    return [];
  }
}

export function saveSentGiftReceipt(receipt: SentGiftReceipt): void {
  if (typeof window === "undefined") return;
  try {
    const prev = readSentGifts().filter((r) => r.giftToken !== receipt.giftToken);
    const next = [receipt, ...prev].slice(0, 12);
    window.localStorage.setItem(SENT_GIFTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

// ---------------------------------------------------------------------------
// Compact 28-char cross-device save code: "ELFPACK1-<19 base64url chars>"
// 13 bytes (100 card bits + 4 zero pad bits) + 1 checksum byte = 14 bytes.
// ---------------------------------------------------------------------------

const SAVE_PREFIX = "ELFPACK1-";
const B64URL_ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function computeChecksum(bytes13: Uint8Array): number {
  let sum = 0x5a;
  for (let i = 0; i < 13; i++) {
    sum = ((sum * 33) ^ bytes13[i]) & 0xff;
  }
  return sum;
}

function encodeBase64Url(bytes: Uint8Array): string {
  let out = "";
  let i = 0;
  while (i < bytes.length) {
    const b0 = bytes[i++] ?? 0;
    const has1 = i < bytes.length;
    const b1 = has1 ? bytes[i++] : 0;
    const has2 = i < bytes.length;
    const b2 = has2 ? bytes[i++] : 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += B64URL_ALPHA[(triplet >> 18) & 0x3f];
    out += B64URL_ALPHA[(triplet >> 12) & 0x3f];
    if (has1) out += B64URL_ALPHA[(triplet >> 6) & 0x3f];
    if (has2) out += B64URL_ALPHA[triplet & 0x3f];
  }
  return out;
}

function decodeBase64Url(str: string): Uint8Array | null {
  if (str.length !== 19) return null; // 14 bytes -> ceil(14*4/3) = 19 unpadded base64url chars
  const out = new Uint8Array(14);
  let outIdx = 0;
  for (let i = 0; i < str.length; i += 4) {
    const c0 = B64URL_ALPHA.indexOf(str[i] ?? "");
    const c1 = B64URL_ALPHA.indexOf(str[i + 1] ?? "");
    const c2 = i + 2 < str.length ? B64URL_ALPHA.indexOf(str[i + 2] ?? "") : 0;
    const c3 = i + 3 < str.length ? B64URL_ALPHA.indexOf(str[i + 3] ?? "") : 0;
    if (c0 < 0 || c1 < 0 || c2 < 0 || c3 < 0) return null;
    if (i + 3 >= str.length && (c2 & 0x03) !== 0) return null;
    const triplet = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    if (outIdx < 14) out[outIdx++] = (triplet >> 16) & 0xff;
    if (outIdx < 14) out[outIdx++] = (triplet >> 8) & 0xff;
    if (outIdx < 14) out[outIdx++] = triplet & 0xff;
  }
  return out;
}

export function encodeDexSaveCode(store: DexStoreMap): string {
  const bytes = new Uint8Array(14);
  for (const key of Object.keys(store)) {
    const id = Number(key);
    if (!Number.isInteger(id) || id < 1 || id > 100) continue;
    const bitIdx = id - 1;
    bytes[bitIdx >> 3] |= 1 << (bitIdx & 7);
  }
  bytes[13] = computeChecksum(bytes);
  return `${SAVE_PREFIX}${encodeBase64Url(bytes)}`;
}

export function decodeDexSaveCode(
  raw: string
): { ok: true; cardIds: number[] } | { ok: false; error: "invalid_format" | "bad_checksum" } {
  const cleaned = raw.trim().replace(/\s+/g, "");
  if (!cleaned.startsWith(SAVE_PREFIX)) {
    return { ok: false, error: "invalid_format" };
  }
  const payload = cleaned.slice(SAVE_PREFIX.length);
  const bytes = decodeBase64Url(payload);
  if (!bytes) return { ok: false, error: "invalid_format" };
  // Top 4 bits of byte 12 (bits 100..103) must be zero
  if ((bytes[12] & 0xf0) !== 0) return { ok: false, error: "invalid_format" };
  if (bytes[13] !== computeChecksum(bytes)) {
    return { ok: false, error: "bad_checksum" };
  }
  const cardIds: number[] = [];
  for (let id = 1; id <= 100; id++) {
    const bitIdx = id - 1;
    if ((bytes[bitIdx >> 3] & (1 << (bitIdx & 7))) !== 0) {
      cardIds.push(id);
    }
  }
  return { ok: true, cardIds };
}

export function importDexSaveCode(
  raw: string
):
  | { ok: true; added: number; importedCount: number; totalUnlocked: number }
  | { ok: false; error: "invalid_format" | "bad_checksum" } {
  const decoded = decodeDexSaveCode(raw);
  if (!decoded.ok) return decoded;

  const store = readDexStore();
  const now = new Date().toISOString();
  let added = 0;

  for (const cardId of decoded.cardIds) {
    const key = String(cardId);
    if (!store[key]) {
      store[key] = {
        cardId,
        count: 1,
        firstUnlockedAt: now,
        lastUnlockedAt: now,
        source: "solo",
      };
      added += 1;
    }
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    window.dispatchEvent(new CustomEvent(DEX_UPDATED_EVENT, { detail: { imported: added } }));
  } catch {
    // ignore storage quota errors
  }

  return {
    ok: true,
    added,
    importedCount: decoded.cardIds.length,
    totalUnlocked: Object.keys(store).length,
  };
}

export function getDexRankTitle(unlockedCount: number): { en: string; zh: string } {
  if (unlockedCount >= 100) return { en: "North Pole Grandmaster", zh: "北极全图鉴传说霸主" };
  if (unlockedCount >= 60) return { en: "Holographic Archivist", zh: "全息闪卡大收藏家" };
  if (unlockedCount >= 30) return { en: "ElfPack Veteran", zh: "圣诞卡包资深猎人" };
  if (unlockedCount >= 10) return { en: "Holiday Collector", zh: "节日集卡达人" };
  if (unlockedCount >= 1) return { en: "Pack Ripper", zh: "新晋撕包玩家" };
  return { en: "Unopened Vault", zh: "尚未启封" };
}
