export type ArchetypeId =
  | "cocoa"
  | "rgb"
  | "naughty"
  | "ninja"
  | "yeti"
  | "fox"
  | "penguin"
  | "boss"
  | "reindeer"
  | "snowman"
  | "cat"
  | "dragon";

export type PaletteVariantId =
  | "classic"
  | "aurora"
  | "cyber"
  | "caramel"
  | "forest"
  | "candy"
  | "obsidian"
  | "crimson";

export type AccessoryId = "none" | "crown" | "shades" | "halo" | "star" | "snowcap";

export type SceneBgId = "fireplace" | "night_snow" | "synth_grid" | "aurora_sky" | "candy_hall" | "coal_vault";

export interface PixelSprite {
  grid: string[];
  palette: Record<string, string>;
  sparkles: [number, number, string][];
}

export interface ComposedVisual {
  archetype: ArchetypeId;
  paletteVariant: PaletteVariantId;
  accessory: AccessoryId;
  scene: SceneBgId;
}

export const PACK_TREE_GRID = [
  ".......Y........",
  "......YYY.......",
  ".......G........",
  "......GGG.......",
  ".....GGRGG......",
  "....GGGGGGG.....",
  ".....GGYGG......",
  "....GGGGGGG.....",
  "...GGBGGGGGG....",
  "..GGGGGRGGGGG...",
  "....GGGGGGG.....",
  "...GGRGGGGYG....",
  "..GGGGGGGGGGG...",
  "......BBB.......",
  "......BBB.......",
  ".....BBBBB......",
];

export const PACK_TREE_PALETTE: Record<string, string> = {
  Y: "#F6CF64",
  G: "#29B368",
  R: "#E63B2E",
  B: "#7A4B2A",
};

export const SCENE_BG_COLORS: Record<SceneBgId, { bg: [string, string]; ray: string; halo: string; accent: string }> = {
  fireplace: {
    bg: ["#2E162B", "#6E281C"],
    ray: "rgba(255, 242, 190, 0.36)",
    halo: "rgba(242, 193, 78, 0.44)",
    accent: "#FF9B54",
  },
  night_snow: {
    bg: ["#0D1829", "#1E3A5F"],
    ray: "rgba(205, 236, 255, 0.34)",
    halo: "rgba(96, 165, 250, 0.40)",
    accent: "#BAE6FD",
  },
  synth_grid: {
    bg: ["#081726", "#164259"],
    ray: "rgba(180, 242, 255, 0.34)",
    halo: "rgba(86, 207, 225, 0.42)",
    accent: "#56CFE1",
  },
  aurora_sky: {
    bg: ["#0C2420", "#1E5648"],
    ray: "rgba(195, 255, 225, 0.34)",
    halo: "rgba(52, 211, 153, 0.40)",
    accent: "#3EE07F",
  },
  candy_hall: {
    bg: ["#281333", "#5C2258"],
    ray: "rgba(255, 210, 245, 0.34)",
    halo: "rgba(232, 121, 249, 0.40)",
    accent: "#F472B6",
  },
  coal_vault: {
    bg: ["#2A0B14", "#661226"],
    ray: "rgba(255, 190, 216, 0.34)",
    halo: "rgba(232, 74, 127, 0.42)",
    accent: "#E84A7F",
  },
};

// Palette overrides shift primary/secondary costume accents so each of 100 cards feels distinctly themed
const PALETTE_OVERRIDES: Record<PaletteVariantId, Record<string, string>> = {
  classic: {},
  aurora: { R: "#22B8CF", r: "#107E91", G: "#3EE07F", g: "#1D8F52", Y: "#B2F2BB" },
  cyber: { R: "#E84A7F", r: "#9E1F4D", G: "#56CFE1", g: "#237A8C", Y: "#FDE047" },
  caramel: { R: "#D97706", r: "#92400E", G: "#65A30D", g: "#3F6212", Y: "#FDE68A" },
  forest: { R: "#15803D", r: "#14532D", G: "#D93829", g: "#991B1B", Y: "#F2C14E" },
  candy: { R: "#F472B6", r: "#BE185D", G: "#60A5FA", g: "#2563EB", Y: "#FEF08A" },
  obsidian: { R: "#334155", r: "#0F172A", G: "#F2C14E", g: "#B45309", Y: "#FFF7CC" },
  crimson: { R: "#DC2626", r: "#7F1D1D", G: "#F59E0B", g: "#B45309", Y: "#FFE494" },
};

export const PIXEL_SPRITES: Record<ArchetypeId, PixelSprite> = {
  cocoa: {
    palette: {
      R: "#D93829", r: "#9E1E16", W: "#FFF8E7", S: "#F7CFA8", s: "#DFA980",
      K: "#141214", G: "#1E7F4B", g: "#135733", Y: "#F2C14E", C: "#6B3A24",
      c: "#472213", H: "#E8F8FF", P: "#FF9A8B",
    },
    sparkles: [[2, 2, "#F2C14E"], [25, 3, "#FF8C42"], [3, 12, "#FFF6D6"], [24, 13, "#F2C14E"]],
    grid: [
      "........YY..........",
      ".......KRRK.........",
      "......KRRRRK........",
      ".....KRRRRRRK.......",
      "....KRRRRrRRRK......",
      "...KWWWWWWWWWWK.....",
      "...KWSSSSSSSSWK.....",
      "...KWSKSSSKSSWK..H..",
      "...KWSPSSSPSSWK.H...",
      "....KWSSsssSWK...H..",
      "...KGGGRRRRGGGK.....",
      "..KGGGGGRRGGGGGK.YY.",
      "..KGGGYGGGGYGGGKYYYY",
      "..KGG.GGGGGG..SSYCCY",
      ".....KGGGGGGK..SYCCY",
      ".....KgGGGGgK...YccY",
      "....KKKKKKKKKK..YYYY",
      "...KKK......KKK.....",
    ],
  },
  rgb: {
    palette: {
      C: "#56CFE1", M: "#E84A7F", G: "#29B368", S: "#F7CFA8",
      K: "#121619", W: "#F6F9FC", Y: "#F2C14E", D: "#2B3640", R: "#D93829",
    },
    sparkles: [[2, 3, "#56CFE1"], [25, 4, "#E84A7F"], [3, 11, "#3EE07F"], [24, 12, "#F2C14E"]],
    grid: [
      "......CCCCCC........",
      ".....CMMMMMMC.......",
      "....CCGGGGGGCC......",
      "....CGGGGGGGGC......",
      "...CCSSSSSSSSCC.....",
      "...CKSKKSSKKSKC.....",
      "...CKSCCCCCCSKS.....",
      "....WSSSSSSSSW......",
      ".....SSRRRRSS.......",
      "....DDDGGGGDDD......",
      "...DDDDGGGGDDDD.....",
      "...DD.DGYYGD.DD.....",
      "..KKKKDDDDDDKKKK....",
      "..KCCCCCCCCCCCCK....",
      "..KCCWCCGGCCMMCK....",
      "..KCCCCCCCCCCCCK....",
      "..KKKKKKKKKKKKKK....",
      "....DDDDDDDDDD......",
    ],
  },
  naughty: {
    palette: {
      B: "#C97B3A", b: "#8F4F1E", W: "#FFF8E7", K: "#121012",
      R: "#E63B2E", G: "#25A85D", P: "#E84A7F", Y: "#F2C14E",
    },
    sparkles: [[3, 3, "#F2C14E"], [25, 3, "#E84A7F"], [2, 12, "#FFF8E7"], [25, 11, "#F2C14E"]],
    grid: [
      "......KBBBBK........",
      ".....KBBBBBBK.......",
      "....KBWWWWWWBK......",
      "...KBBKKKKKKBBK.....",
      "...KBKKWKKWKKBK.....",
      "...KBBKKKKKKBBK.....",
      "....KBBBBBBBBK......",
      "....KBBWWWWBBK..RR..",
      ".....KBBBBBBK..RWR..",
      "..KBBBBBBBBBBBBKR...",
      ".KBWBBBBBGGBBBBBWR..",
      "..KBBBBBBGGBBBBKW...",
      "....KBBBBBBBBK..R...",
      "....KBBBPPBBBK..W...",
      "....KBBBBBBBBK..R...",
      "...KBBBB..BBBBK.....",
      "..KBWBB....BBWBK....",
      "..KbbbK....KbbbK....",
    ],
  },
  ninja: {
    palette: {
      N: "#1F2D45", n: "#121B2B", R: "#D93829", r: "#9E1E16",
      S: "#F7CFA8", K: "#0C1017", Y: "#F2C14E", G: "#29B368", W: "#FFF8E7",
    },
    sparkles: [[2, 2, "#F2C14E"], [25, 4, "#93C5FD"], [3, 13, "#FFF8E7"], [24, 13, "#F2C14E"]],
    grid: [
      "......KNNNNK........",
      ".....KNNNNNNK.......",
      "....KRRRRRRRRK......",
      "....KNNNNNNNNK.RR...",
      "....KNSSSSSSNK..RR..",
      "....KNSKSSKSNK...R..",
      "....KNNNNNNNNK......",
      ".....KRRRRRRK.......",
      "....KNNRRRRNNK.YYYY.",
      "...KNNNNRRNNNNKYGGYK",
      "...KNN.NNNN.SSKYGGYK",
      ".......NNNN..SKYGGYK",
      "......KNNNNK..KYYYYK",
      "......KNnnNK........",
      ".....KNN..NNK.......",
      ".....KNK..KNK.......",
      "....KKK....KKK......",
      "....................",
    ],
  },
  yeti: {
    palette: {
      W: "#F3F7F9", w: "#CBD8E0", K: "#141A1E", R: "#D93829",
      C: "#6EC6E6", P: "#FF9A8B", Y: "#F2C14E", G: "#1E7F4B",
    },
    sparkles: [[2, 3, "#FFF8E7"], [25, 2, "#F2C14E"], [4, 13, "#86EFAC"], [24, 12, "#FFF8E7"]],
    grid: [
      "........YY..........",
      ".......KRRK.........",
      "......KRRRRK........",
      ".....KWWWWWWK.......",
      "....KWWWWWWWWK......",
      "...KWWCCCCCCWWK.....",
      "...KWCKCCCCKCWK.....",
      "...KWWCPCCPCWWK.....",
      "..KWWWWWWWWWWWWK....",
      "..KWWwwWWWWwwWWK.KK.",
      ".KWWWwWWWWWWwWWKRRRR",
      ".KWW.WWWWWWWW.WKRYRR",
      ".KK..WWWWWWWW..KRRRR",
      ".....KWWwwWWK...KRRK",
      ".....KWW..WWK.......",
      "....KWWK..KWWK......",
      "....KKK....KKK......",
      "....................",
    ],
  },
  fox: {
    palette: {
      O: "#E87A35", o: "#B8551B", W: "#FFF8EE", K: "#161216",
      R: "#D93829", G: "#1E7F4B", C: "#56CFE1", M: "#E84A7F", Y: "#F2C14E",
    },
    sparkles: [[2, 2, "#F2C14E"], [25, 3, "#C084FC"], [3, 12, "#FFF8E7"], [24, 13, "#F2C14E"]],
    grid: [
      "....KK......KK......",
      "...KOOK....KOOK.....",
      "...KOOWK..KWOOK.....",
      "...KOOOOOOOOOOK.....",
      "..KOOOOOOOOOOOOK....",
      "..KOOCCCCCCCCOOK....",
      "..KOOCWCMMCWCOOK....",
      "...KOWWWWWWWWOK.....",
      "....KWWKWWKWWK......",
      "....KRRRRGGGGK......",
      "...KOOOORROOOOK.YYYY",
      "...KOO.OOOO.OOKYRWYR",
      "..KOO..OOOO..OKYRWYR",
      ".KOOK.KOOOOK...KRRRK",
      ".KWWK.KOooOK........",
      "..KK..KO..OK........",
      "......KK..KK........",
      "....................",
    ],
  },
  penguin: {
    palette: {
      D: "#1C2938", d: "#111924", W: "#F6FAFC", O: "#F59E0B",
      R: "#D93829", G: "#1E7F4B", K: "#0D131A", C: "#93E6F7", Y: "#F2C14E",
    },
    sparkles: [[2, 2, "#93E6F7"], [24, 3, "#FFF8E7"], [3, 12, "#F2C14E"], [25, 11, "#93E6F7"]],
    grid: [
      ".......KRRK....CC...",
      "......KRRRRK....C...",
      ".....KWWWWWWK..CC...",
      "....KDDDDDDDDK......",
      "...KDDWWWWWWDDK.....",
      "...KDWKWWWWKWDK.....",
      "...KDDWWOOOWDDK.....",
      "...KDDWWWWWWDDK.....",
      "..KDRRGGGGGGGRDK....",
      "..KDRGRRRRRGRGDK....",
      "..KDRGGGGGGGGRDK....",
      "..KDRRGRRRRGRRDK....",
      "...KDDWWWWWWDDK.....",
      "...KDDWWWWWWDDK.....",
      "....KDDDDDDDDK......",
      "....KOOK..KOOK......",
      "....KKKK..KKKK......",
      "....................",
    ],
  },
  boss: {
    palette: {
      R: "#D93829", r: "#9E1E16", W: "#FFF8E7", S: "#F7CFA8",
      K: "#141214", Y: "#F2C14E", G: "#1E7F4B", B: "#8B5A2B", C: "#BAE6FD",
    },
    sparkles: [[2, 2, "#F2C14E"], [25, 3, "#FFF8E7"], [3, 13, "#F2C14E"], [24, 12, "#FBBF24"]],
    grid: [
      "........YY..........",
      ".......KRRK.........",
      "......KRRRRK........",
      ".....KYYYYYYK.......",
      "....KWWWWWWWWK......",
      "....KWSSSSSSWK......",
      "...KWKCCKKCCKWK.....",
      "....KWSSSSSSWK......",
      ".....KWWWWWWK.......",
      "...KRRRRYYRRRRK.BBBB",
      "..KRRRRRYYRRRRRKBWWB",
      "..KRR.RRYYRR.SSKBWGB",
      "......RRYYRR..SKBWWB",
      ".....KYYYYYYK...BBBB",
      ".....KRRRRRRK.......",
      ".....KRR..RRK.......",
      "....KKKK..KKKK......",
      "....................",
    ],
  },
  reindeer: {
    palette: {
      B: "#9A6238", b: "#6E4121", L: "#D7A97E", K: "#141010",
      R: "#E63B2E", G: "#1E7F4B", Y: "#F2C14E", W: "#FFF8E7",
    },
    sparkles: [[2, 3, "#F2C14E"], [25, 2, "#FF6B6B"], [3, 13, "#FFF8E7"], [24, 13, "#F2C14E"]],
    grid: [
      "..YY..........YY....",
      "...Y.Y......Y.Y.....",
      "....YY......YY......",
      ".....KBBBBBBK.......",
      "....KBBBBBBBBK......",
      "...KBKBBBBBBKBK.....",
      "...KBBLLLLLLBBK.....",
      "...KBBLRRLBBBK......",
      "....KBBLLLLBBK......",
      "....KGGGGGGGGK......",
      "...KGGYGGGGYGGK.....",
      "...KBBBBBBBBBBK.....",
      "...KBB.BBBB.BBK.....",
      "......KBBBBK........",
      ".....KBB..BBK.......",
      ".....KBK..KBK.......",
      "....KKK....KKK......",
      "....................",
    ],
  },
  snowman: {
    palette: {
      W: "#F7FBFF", w: "#CBD9E6", K: "#13171C", O: "#F97316",
      R: "#D93829", G: "#1E7F4B", Y: "#F2C14E", B: "#6B4226",
    },
    sparkles: [[2, 2, "#BAE6FD"], [25, 3, "#FFF8E7"], [3, 12, "#F2C14E"], [24, 12, "#BAE6FD"]],
    grid: [
      "......KKKKKK........",
      "......KRRRRK........",
      ".....KKKKKKKK.......",
      ".....KWWWWWWK.......",
      "....KWWKWWKWWK......",
      "....KWWWOOWWWK......",
      ".....KWWWWWWK.......",
      "....KRRRRRRRRK......",
      "..BBKWWWRRWWWKBB....",
      ".B..KWWKWWKWWK..B...",
      "....KWWWWWWWWK......",
      "...KWWWWKWWWWWk.....",
      "...KWWWWWWWWWWK.....",
      "...KWWwWWWWwWWK.....",
      "....KWWWWWWWWK......",
      ".....KKKKKKKK.......",
      "....................",
      "....................",
    ],
  },
  cat: {
    palette: {
      O: "#F59E0B", o: "#C26D0A", W: "#FFFDF7", K: "#151212",
      R: "#D93829", G: "#1E7F4B", P: "#FF8FAB", Y: "#F2C14E",
    },
    sparkles: [[2, 2, "#F2C14E"], [25, 4, "#3EE07F"], [3, 13, "#FF8FAB"], [24, 12, "#F2C14E"]],
    grid: [
      "....KK......KK......",
      "...KORK....KORK.....",
      "...KOPK....KPOK.....",
      "...KOOOOOOOOOOK.....",
      "..KOOOWWWWWWOOK.....",
      "..KOOKWWWWWWKOK.....",
      "..KOOOWWPPWWOOK.....",
      "...KOOOOOOOOOK......",
      "....KRRRRRRRRK..YY..",
      "...KOOOOYYOOOOKYGGY.",
      "...KOO.OOOO.OOKGRRG.",
      "..KOO..OOOO..OKGGGG.",
      "..KK..KOOOOOK..KGGK.",
      "......KOooOOK.......",
      ".....KOO..OOK.......",
      ".....KWW..WWK.......",
      ".....KKK..KKK.......",
      "....................",
    ],
  },
  dragon: {
    palette: {
      G: "#1E9E5A", g: "#126338", Y: "#F2C14E", R: "#E63B2E",
      W: "#FFF8E7", K: "#0F1713", O: "#FF7A2F", C: "#56CFE1",
    },
    sparkles: [[2, 2, "#FF7A2F"], [25, 3, "#F2C14E"], [3, 12, "#56CFE1"], [24, 13, "#FF7A2F"]],
    grid: [
      "....YY......YY......",
      "....KGGK..KGGK......",
      "...KGGGGGGGGGGK.....",
      "..KGGGKGGGGKGGGK....",
      "..KGGGGGGGGGGGGK.OO.",
      "...KGGYYYYYYGGK.OYYO",
      "....KGGGGGGGGK...OO.",
      "..RRKGGYYYYGGKRR....",
      ".RRRKGGYYYYGGKRRR...",
      ".RR.KGGYYYYGGK.RR...",
      "....KGGGGGGGGK......",
      "....KGGgGGgGGK......",
      ".....KGGGGGGK.......",
      "....KGGK..KGGK......",
      "....KYYK..KYYK......",
      "....KKKK..KKKK......",
      "....................",
      "....................",
    ],
  },
};

export function resolveComposedPalette(
  archetype: ArchetypeId,
  variant: PaletteVariantId
): Record<string, string> {
  const base = PIXEL_SPRITES[archetype].palette;
  const overrides = PALETTE_OVERRIDES[variant];
  const merged: Record<string, string> = { ...base };
  for (const [k, v] of Object.entries(overrides)) {
    if (k in merged) merged[k] = v;
  }
  return merged;
}

export function drawAccessoryPixels(
  drawPx: (gx: number, gy: number, color: string) => void,
  accessory: AccessoryId
) {
  if (accessory === "none") return;
  if (accessory === "crown") {
    // Mini gold pixel crown floating top-left/center accent
    const pts: [number, number, string][] = [
      [12, 0, "#F2C14E"], [14, 0, "#FFF4B8"], [16, 0, "#F2C14E"],
      [12, 1, "#D99B26"], [13, 1, "#F2C14E"], [14, 1, "#E63B2E"], [15, 1, "#F2C14E"], [16, 1, "#D99B26"],
    ];
    pts.forEach(([x, y, c]) => drawPx(x, y, c));
  } else if (accessory === "halo") {
    for (let x = 11; x <= 18; x++) {
      drawPx(x, 0, x % 2 === 0 ? "#FFF7CC" : "#F2C14E");
    }
  } else if (accessory === "shades") {
    // Floating pixel star-shades emblem on upper-right
    const pts: [number, number, string][] = [
      [23, 5, "#56CFE1"], [24, 5, "#111827"], [25, 5, "#56CFE1"], [26, 5, "#111827"], [27, 5, "#56CFE1"],
      [24, 6, "#E84A7F"], [26, 6, "#E84A7F"],
    ];
    pts.forEach(([x, y, c]) => drawPx(x, y, c));
  } else if (accessory === "star") {
    const pts: [number, number, string][] = [
      [4, 5, "#FFF7CC"], [3, 6, "#F2C14E"], [4, 6, "#FFFFFF"], [5, 6, "#F2C14E"], [4, 7, "#FFF7CC"],
    ];
    pts.forEach(([x, y, c]) => drawPx(x, y, c));
  } else if (accessory === "snowcap") {
    const pts: [number, number, string][] = [
      [3, 4, "#E0F2FE"], [2, 5, "#BAE6FD"], [3, 5, "#FFFFFF"], [4, 5, "#BAE6FD"], [3, 6, "#E0F2FE"],
      [25, 8, "#E0F2FE"], [24, 9, "#BAE6FD"], [25, 9, "#FFFFFF"], [26, 9, "#BAE6FD"], [25, 10, "#E0F2FE"],
    ];
    pts.forEach(([x, y, c]) => drawPx(x, y, c));
  }
}

export function drawPixelGrid(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  palette: Record<string, string>,
  ox: number,
  oy: number,
  cell: number
) {
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch !== "." && palette[ch]) {
        ctx.fillStyle = palette[ch];
        ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
      }
    }
  }
}

export function drawComposedSceneToCanvas(
  ctx: CanvasRenderingContext2D,
  visual: ComposedVisual,
  x0: number,
  y0: number,
  width: number,
  height: number
) {
  const sceneMeta = SCENE_BG_COLORS[visual.scene];
  const sprite = PIXEL_SPRITES[visual.archetype];
  const palette = resolveComposedPalette(visual.archetype, visual.paletteVariant);

  const ag = ctx.createLinearGradient(0, y0, 0, y0 + height);
  ag.addColorStop(0, sceneMeta.bg[0]);
  ag.addColorStop(1, sceneMeta.bg[1]);
  ctx.fillStyle = ag;
  ctx.fillRect(x0, y0, width, height);

  // Subtle floor band
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.fillRect(x0, y0 + Math.floor(height * 0.8), width, height - Math.floor(height * 0.8));

  // Scene-specific micro-backdrop accents
  if (visual.scene === "synth_grid") {
    ctx.fillStyle = "rgba(86, 207, 225, 0.16)";
    ctx.fillRect(x0, y0 + Math.floor(height * 0.8), width, 3);
  } else if (visual.scene === "fireplace") {
    ctx.fillStyle = "rgba(255, 155, 84, 0.2)";
    ctx.fillRect(x0, y0 + Math.floor(height * 0.8), width, 3);
  } else if (visual.scene === "coal_vault") {
    ctx.fillStyle = "rgba(232, 74, 127, 0.22)";
    ctx.fillRect(x0, y0 + Math.floor(height * 0.8), width, 3);
  }

  const rows = sprite.grid.length;
  const cols = sprite.grid[0].length;
  const padX = 5;
  const padTop = 3;
  const padBottom = 1;
  const gridW = cols + padX * 2;
  const gridH = rows + padTop + padBottom;
  const cell = Math.max(2, Math.floor(Math.min(width / gridW, height / gridH)));
  const ox = x0 + Math.floor((width - gridW * cell) / 2);
  const oy = y0 + Math.floor((height - gridH * cell) / 2);

  // Sparkles
  for (const [sx, sy, col] of sprite.sparkles) {
    ctx.fillStyle = col;
    ctx.fillRect(ox + sx * cell, oy + (sy + 1) * cell, cell, cell);
  }

  // Character grid
  drawPixelGrid(ctx, sprite.grid, palette, ox + padX * cell, oy + padTop * cell, cell);

  // Accessory overlay (shifted +1 row so crown/halo never touch top border)
  drawAccessoryPixels((gx, gy, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(ox + gx * cell, oy + (gy + 1) * cell, cell, cell);
  }, visual.accessory);
}
