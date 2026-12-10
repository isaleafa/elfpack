import { describe, expect, it, vi } from "vitest";
import { buildCachedPngResponse, PngLruCache } from "./pngCache";

describe("PngLruCache", () => {
  it("caches rendered bytes and serves subsequent calls as HIT", async () => {
    const cache = new PngLruCache(4);
    const renderer = vi.fn(async () => new Uint8Array([137, 80, 78, 71]));

    const first = await cache.getOrRender("39:zh", renderer);
    const second = await cache.getOrRender("39:zh", renderer);

    expect(first.cacheState).toBe("MISS");
    expect(second.cacheState).toBe("HIT");
    expect(second.bytes).toEqual(first.bytes);
    expect(renderer).toHaveBeenCalledTimes(1);
  });

  it("coalesces concurrent cache-miss requests into a single render", async () => {
    const cache = new PngLruCache(4);
    const renderer = vi.fn(
      () =>
        new Promise<Uint8Array>((resolve) => {
          setTimeout(() => resolve(new Uint8Array([1, 2, 3, 4])), 20);
        })
    );

    const results = await Promise.all(
      Array.from({ length: 20 }, () => cache.getOrRender("07:zh", renderer))
    );

    expect(renderer).toHaveBeenCalledTimes(1);
    expect(results.filter((r) => r.cacheState === "MISS")).toHaveLength(1);
    expect(results.filter((r) => r.cacheState === "HIT")).toHaveLength(19);
    for (const r of results) {
      expect(r.bytes).toEqual(new Uint8Array([1, 2, 3, 4]));
    }
  });

  it("evicts the least-recently-used entry when capacity is exceeded", async () => {
    const cache = new PngLruCache(2);
    await cache.getOrRender("a", async () => new Uint8Array([1]));
    await cache.getOrRender("b", async () => new Uint8Array([2]));
    // Touch "a" so "b" becomes least recently used
    await cache.getOrRender("a", async () => new Uint8Array([99]));
    await cache.getOrRender("c", async () => new Uint8Array([3]));

    const spy = vi.fn(async () => new Uint8Array([22]));
    const hitA = await cache.getOrRender("a", spy);
    expect(hitA.cacheState).toBe("HIT");
    expect(hitA.bytes).toEqual(new Uint8Array([1]));

    const missB = await cache.getOrRender("b", spy);
    expect(missB.cacheState).toBe("MISS");
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("clears failed in-flight entries so subsequent retries succeed", async () => {
    const cache = new PngLruCache(2);
    await expect(
      cache.getOrRender("fail", async () => {
        throw new Error("boom");
      })
    ).rejects.toThrow("boom");

    const ok = await cache.getOrRender("fail", async () => new Uint8Array([7, 8]));
    expect(ok.cacheState).toBe("MISS");
    expect(ok.bytes).toEqual(new Uint8Array([7, 8]));
  });

  it("emits CDN and Cloudflare edge cache headers on PNG responses", async () => {
    const res = buildCachedPngResponse(new Uint8Array([137, 80, 78, 71]), "HIT");
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("X-ElfPack-Cache")).toBe("HIT");
    expect(res.headers.get("Cloudflare-CDN-Cache-Control")).toContain("immutable");
    expect(res.headers.get("Cache-Control")).toContain("s-maxage=31536000");
  });
});
