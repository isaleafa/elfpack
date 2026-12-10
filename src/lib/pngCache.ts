export type PngCacheState = "HIT" | "MISS";

/**
 * Bounded in-memory LRU PNG buffer cache with concurrent in-flight request coalescing.
 * Prevents thundering herds on `next/og` endpoints when many users save the same card/poster at once.
 */
export class PngLruCache {
  private readonly maxEntries: number;
  private readonly store = new Map<string, Uint8Array>();
  private readonly inFlight = new Map<string, Promise<Uint8Array>>();

  constructor(maxEntries: number) {
    this.maxEntries = Math.max(1, maxEntries);
  }

  get size(): number {
    return this.store.size;
  }

  async getOrRender(
    key: string,
    renderer: () => Promise<Uint8Array>
  ): Promise<{ bytes: Uint8Array; cacheState: PngCacheState }> {
    const cached = this.store.get(key);
    if (cached) {
      // Refresh LRU recency
      this.store.delete(key);
      this.store.set(key, cached);
      return { bytes: cached, cacheState: "HIT" };
    }

    const existingFlight = this.inFlight.get(key);
    if (existingFlight) {
      const bytes = await existingFlight;
      return { bytes, cacheState: "HIT" };
    }

    const flight = (async () => {
      const bytes = await renderer();
      if (this.store.size >= this.maxEntries) {
        const oldestKey = this.store.keys().next().value;
        if (oldestKey !== undefined) {
          this.store.delete(oldestKey);
        }
      }
      this.store.set(key, bytes);
      return bytes;
    })();

    this.inFlight.set(key, flight);
    try {
      const bytes = await flight;
      return { bytes, cacheState: "MISS" };
    } finally {
      this.inFlight.delete(key);
    }
  }

  clear(): void {
    this.store.clear();
    this.inFlight.clear();
  }
}

export function buildCachedPngResponse(
  bytes: Uint8Array,
  cacheState: PngCacheState,
  extraHeaders?: Record<string, string>
): Response {
  const body = new Uint8Array(bytes.byteLength);
  body.set(bytes);
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Content-Length": String(body.byteLength),
      "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable",
      "CDN-Cache-Control": "public, max-age=31536000, immutable",
      "Cloudflare-CDN-Cache-Control": "public, max-age=31536000, immutable",
      "X-ElfPack-Cache": cacheState,
      ...extraHeaders,
    },
  });
}
