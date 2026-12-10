// Manifest of cards that have bespoke 64x48-style retro chibi pixel artwork in /public/cards/XXX.jpg,
// plus a single-file 10x10 WebP sprite atlas (/public/cards/atlas.webp) for 0ms instant card reveals.

export const CARD_ART_VERSION = "5";
export const CARD_ATLAS_URL = `/cards/atlas.webp?v=${CARD_ART_VERSION}`;
export const ATLAS_COLS = 10;
export const ATLAS_CELL_W = 240;
export const ATLAS_CELL_H = 180;

export const BESPOKE_CARD_IDS: ReadonlySet<number> = new Set<number>([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
  21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40,
  41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60,
  61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80,
  81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100,
]);

export function formatCardArtFilename(cardId: number): string {
  return `${String(cardId).padStart(3, "0")}.jpg`;
}

export function getBespokeCardArtUrl(cardId: number): string | null {
  if (!BESPOKE_CARD_IDS.has(cardId)) return null;
  return `/cards/${formatCardArtFilename(cardId)}?v=${CARD_ART_VERSION}`;
}

export function getCardAtlasRect(cardId: number): { sx: number; sy: number; sw: number; sh: number } {
  const idx = Math.max(0, Math.min(99, Math.round(cardId) - 1));
  const col = idx % ATLAS_COLS;
  const row = Math.floor(idx / ATLAS_COLS);
  return {
    sx: col * ATLAS_CELL_W,
    sy: row * ATLAS_CELL_H,
    sw: ATLAS_CELL_W,
    sh: ATLAS_CELL_H,
  };
}

let atlasImage: HTMLImageElement | null = null;
let atlasPromise: Promise<HTMLImageElement | null> | null = null;

/** Synchronously returns the decoded 100-card atlas if already in memory (0ms). */
export function getLoadedCardAtlas(): HTMLImageElement | null {
  return atlasImage;
}

/**
 * Starts a single silent fetch + GPU decode of the 100-card WebP atlas (~738 KB).
 * Safe to call multiple times from SiteShell / FoilPack3D; de-duplicated automatically.
 */
export function preloadCardAtlas(): Promise<HTMLImageElement | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (atlasImage) return Promise.resolve(atlasImage);
  if (atlasPromise) return atlasPromise;

  atlasPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const finish = () => {
      atlasImage = img;
      resolve(img);
    };
    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().then(finish, finish);
      } else {
        finish();
      }
    };
    img.onerror = () => {
      atlasPromise = null;
      resolve(null);
    };
    img.src = CARD_ATLAS_URL;
  });

  return atlasPromise;
}
