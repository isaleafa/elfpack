<div align="center">

<img src="./public/brand-icon.png" alt="ElfPack icon" width="72" />

# ElfPack 2026

**Hand-tear 3D retro pixel holiday foil packs in the browser — zero login, zero Three.js, zero LLM API cost.**

[Live Demo](https://elfpack.isaleafa.cv) · [简体中文](./README.zh-CN.md)

</div>

---

ElfPack is a small, self-hostable holiday collectible card game built for the web. Drag across the foil seam to physically rip open a 3D booster pack, flip 5-card draws, collect 100 retro pixel holiday cards, gift duplicate copies to friends as one-time 3D packs, take a 16-type Holiday MBTI quiz, and export a shareable collector poster.

<div align="center">
  <img src="./docs/assets/showcase-poster.png" alt="ElfPack 2026 Collector Showcase Poster" width="460" />
</div>

## What's Inside

- **Custom WebGL 1 3D Foil Pack (No Three.js)**
  - Hand-written vertex deformation, normal recomputation, metallic crimp lighting, and holographic card shader in ~2.6K lines of TypeScript (`src/components/FoilPack3D.tsx`).
  - Drag along the top seam to tear at your own pace (release halfway and the foil stays partially peeled); drag the body to inspect in 360°. Automatically falls back to a full-featured 2D holo mode when WebGL is unavailable.
  - **Seam Rarity Suspense**: when tearing past halfway on an `SSR`, `UR`, or `0.1% Rainbow` pull, rose-gold / 24K gold / prismatic light leaks out of the torn seam with subtle pulse motion, rising audio harmonics, and mobile haptics.
- **Single Hand-Tear & 5-Card Reveal Stage**
  - Pull one pack at a time, or switch to `5-Card Draw` where five 3D cards glide out and fan across the stage.
  - Includes an **Auto-Rip** mode with configurable stop rules (`Stop on UR+`, `Stop on SSR+`, `Stop on New`, or `Non-Stop`).
- **100 Unique Holiday Cards & Spoiler-Free Dex**
  - 5 rarity tiers with TCG chase odds: `60.9% N` (Bronze) · `28% SR` (Silver) · `10% SSR` (Rose-Gold) · `1% UR` (24K Gold) · `0.1% Rainbow Secret`.
  - Unowned slots in `/dex` stay identical mystery `?` card backs so locked rarities never leak.
  - Inspect any unlocked card in place (both right after pulling and inside `/dex`) with 360° zoom, static HD PNG view, and one-click download.
- **Milestone Foil Pack Skins**
  - Unlock alternate 3D foil wraps as your collection grows (visual only, odds stay unchanged): **Classic Red** (default), **Aurora Ice** (10 cards), **Obsidian Gold** (30 cards), and **Prism Secret** (pull any `0.1%` Rainbow card).
- **Zero-Login Sync & Friend Gifting**
  - Collection progress lives in `localStorage` and syncs across devices via a compact 28-character checksummed save code (`ELFPACK1-...`).
  - Whenever you own duplicates (`×2+`), mint a one-time `/gift/<token>` link right from the card inspector so a friend can rip open their own 3D pack to claim it (you always keep at least `×1`).
- **16-Type Holiday MBTI Quiz & Collector Poster**
  - `/quiz`: 16 quick Likert-scale questions that match you to one of 16 holiday archetypes (`CWEG`–`PKLM`), generate a server-rendered PNG card, and unlock a companion card.
  - `/dex`: generates a `1080×1560` retro pixel showcase poster entirely on a client-side Canvas, combining your vault progress, rarity counts, top 6 rarest cards, custom nickname, and Holiday MBTI badge.
- **Zero-Dependency Web Audio SFX**
  - Synthesized foil crinkles, 8-bit unlock arpeggios, rarity charge cues, and hover blips using pure Web Audio API (`src/lib/sfx.ts`).
- **Live Telemetry Board (`/live`)**
  - Lightweight aggregate counter of page views, pulls, rarity distribution, quiz results, and recent rare drops.

## Tech Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router) + React 19 + TypeScript |
| Styling | Tailwind CSS v4 + custom pixel UI font (Fusion Pixel subset + Silkscreen) |
| 3D & Audio | Raw WebGL 1 + Canvas 2D textures + Web Audio API (0 external 3D/audio deps) |
| Card PNG Rendering | Next.js `ImageResponse` with subsetted CJK font + LRU cache |
| Persistence | Local JSON files in `.local-data/` by default; optional Neon Postgres via `DATABASE_URL` + Drizzle ORM |
| Testing | Vitest (`pnpm test`) |
| Deployment | Multi-stage Docker (`node:22-alpine`) + optional Cloudflare Tunnel |

## Quick Start

Requires **Node.js 20+** and **pnpm 10+**.

```bash
git clone git@github.com:isaleafa/elfpack.git
cd elfpack
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) and rip your first pack.

### Useful Scripts

```bash
pnpm dev        # Start local dev server (Turbopack)
pnpm build      # Production build
pnpm start      # Start production server
pnpm typecheck  # TypeScript check (tsc --noEmit)
pnpm test       # Run Vitest unit test suite
pnpm lint       # ESLint check
```

## Self-Hosting with Docker

`Dockerfile` and `docker-compose.yml` are ready out of the box. By default the app runs on port `3088` and persists gifts and `/live` analytics to `./data` without needing a database.

```bash
docker compose build elfpack
docker compose up -d --no-deps elfpack
```

If you also want to expose it via Cloudflare Tunnel, place your tunnel credentials and `config.yml` under `./cloudflared/` and start the full stack with `docker compose up -d`.

### Environment Variables

All environment variables are optional:

| Variable | Default | Purpose |
| --- | --- | --- |
| `ELFPACK_DATA_DIR` | `./.local-data` (`/app/.local-data` in Docker) | Directory for local JSON persistence (`gifts.json`, `analytics.json`) |
| `DATABASE_URL` | *(unset)* | Optional Neon Postgres connection string for gift persistence |
| `ELFPACK_GIFT_IP_HOURLY_LIMIT` | `60` | Per-IP hourly rate limit for minting gift links |
| `ELFPACK_GIFT_GLOBAL_HOURLY_LIMIT` | `20000` | Global hourly rate limit for minting gift links |

## Project Structure

```text
src/
├── app/
│   ├── page.tsx                  # Home: Single hand-tear & 5-card reveal stage
│   ├── dex/page.tsx              # 100-card collector vault, save codes & poster export
│   ├── quiz/page.tsx             # 16-type Holiday MBTI personality test
│   ├── gift/[giftToken]/page.tsx # Friend gift claim & 3D unwrap page
│   ├── live/page.tsx             # Aggregate live drop & quiz stats
│   └── api/                      # Card/MBTI PNG routes, gifts API, analytics tracking
├── components/
│   ├── FoilPack3D.tsx            # Custom WebGL 1 3D foil pack, seam glow & 5-card stage
│   ├── FoilPack2DFallback.tsx    # Automatic 2D holo fallback when WebGL is unavailable
│   ├── MultiPackFiveDraw.tsx     # 5-card draw controller & auto-rip loop
│   ├── CardInspectorModal.tsx    # Shared 360° card inspector, static PNG & gift composer
│   ├── PackSkinSelector.tsx      # Milestone-unlocked foil pack skin switcher
│   ├── RareCardSpotlight.tsx     # Dramatic backlit reveal modal for SSR / UR / Rainbow
│   └── DexPosterModal.tsx        # Client-side 1080×1560 collector poster preview
└── lib/
    ├── cardDex.ts                # All 100 card definitions & chase-odds pull engine
    ├── holidayMbti.ts            # 16 questions & 16 Holiday MBTI profiles
    ├── collection.ts             # localStorage Dex, save-code codec & tear-hint state
    ├── packSkins.ts              # Pack skin definitions & unlock rules
    ├── dexPoster.ts              # Canvas 2D showcase poster renderer
    ├── sfx.ts                    # Web Audio API retro sound synthesizer
    ├── giftStorage.ts            # Dual-backend gift store (local JSON / Neon Postgres)
    └── security.ts               # Tokens, timing-safe digest compare & sliding-window limiter
```

## Credits

- **Fusion Pixel Font** by [TakWolf](https://github.com/TakWolf/fusion-pixel-font) (SIL OFL 1.1, license included in `public/fonts/elfpack-ui-pixel-OFL.txt`)
- **Silkscreen** pixel display font via `next/font/google`
- Built with Next.js, Tailwind CSS, and pure WebGL 1

## License

[MIT](./LICENSE) © 2026 isaleafa. Note that bundled third-party fonts retain their own licenses (see `public/fonts/elfpack-ui-pixel-OFL.txt`).
