// Zero-dependency Web Audio API retro arcade & tactile foil sound engine
import type { Rarity } from "./types";

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let mutedState = false;
let lastTearSoundAt = 0;

function ensureCtx(): AudioContext | null {
  if (typeof window === "undefined" || mutedState) return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate * 0.25);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

export function isSfxMuted(): boolean {
  return mutedState;
}

export function setSfxMuted(muted: boolean) {
  mutedState = muted;
  try {
    window.localStorage.setItem("elfpack_muted", muted ? "1" : "0");
  } catch {
    // ignore
  }
}

export function loadSfxMutePref(): boolean {
  try {
    mutedState = window.localStorage.getItem("elfpack_muted") === "1";
  } catch {
    mutedState = false;
  }
  return mutedState;
}

// Reactive crinkle-tear sound proportional to live tear delta & progress!
export function playTearTick(progress: number, intensity = 1, rarity?: Rarity) {
  const nowMs = performance.now();
  if (nowMs - lastTearSoundAt < 34) return;
  lastTearSoundAt = nowMs;

  const ctx = ensureCtx();
  if (!ctx) return;

  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = "bandpass";
  // Foil pitch rises subtly as tension builds toward snap threshold
  const highRarityBoost =
    progress > 0.36 && (rarity === "SSR" || rarity === "UR" || rarity === "NAUGHTY")
      ? (progress - 0.36) * 1400
      : 0;
  bandpass.frequency.setValueAtTime(2400 + progress * 2200 + highRarityBoost + Math.random() * 500, t);
  bandpass.Q.setValueAtTime(2.6, t);

  const gain = ctx.createGain();
  const vol = Math.min(0.22, 0.08 + intensity * 0.12);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.048);

  src.connect(bandpass);
  bandpass.connect(gain);
  gain.connect(ctx.destination);
  src.start(t);
  src.stop(t + 0.052);

  // Rising metallic shimmer overtone when tearing past halfway on SSR / UR / Rainbow packs
  if (progress > 0.36 && (rarity === "SSR" || rarity === "UR" || rarity === "NAUGHTY")) {
    const tease = Math.min(1, (progress - 0.36) / 0.46);
    const osc = ctx.createOscillator();
    osc.type = rarity === "NAUGHTY" ? "sine" : "triangle";
    const baseHz = rarity === "NAUGHTY" ? 780 : rarity === "UR" ? 660 : 560;
    osc.frequency.setValueAtTime(baseHz + tease * (rarity === "NAUGHTY" ? 620 : 440), t);
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.018 + tease * 0.042, t);
    shimmerGain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    osc.connect(shimmerGain);
    shimmerGain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.07);
  }
}

// Crisp crystalline glint cue + subtle mobile haptic when a rare light first leaks through the torn seam
export function playSeamRarityPulse(rarity: "SSR" | "UR" | "NAUGHTY") {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(rarity === "NAUGHTY" ? [14, 24, 28] : rarity === "UR" ? [14, 22, 20] : 14);
    } catch {
      // ignore
    }
  }
  const ctx = ensureCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const freqs =
    rarity === "NAUGHTY" ? [880, 1318.51, 1760] : rarity === "UR" ? [783.99, 1174.66] : [659.25, 987.77];
  freqs.forEach((hz, idx) => {
    const start = t + idx * 0.045;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(hz, start);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, start);
    g.gain.linearRampToValueAtTime(0.065, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.19);
  });
}

// Crisp snap + PvZ / 8-bit joyous radiant fanfare arpeggio!
export function playSnapUnlockFanfare(isHighRarity: boolean) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const t = ctx.currentTime;

  // 1. Foil snap pop
  const popSrc = ctx.createBufferSource();
  popSrc.buffer = getNoiseBuffer(ctx);
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(1400, t);
  const popGain = ctx.createGain();
  popGain.gain.setValueAtTime(0.26, t);
  popGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  popSrc.connect(hp);
  hp.connect(popGain);
  popGain.connect(ctx.destination);
  popSrc.start(t);
  popSrc.stop(t + 0.13);

  // 2. Warm 8-bit holiday unlock chord arpeggio (C5 - E5 - G5 - B5 - C6 [+ E6 for SSR/UR/NAUGHTY])
  const notes = isHighRarity
    ? [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51]
    : [523.25, 659.25, 783.99, 1046.5];

  notes.forEach((freq, idx) => {
    const start = t + 0.08 + idx * 0.075;
    const osc = ctx.createOscillator();
    osc.type = idx === notes.length - 1 ? "triangle" : "square";
    osc.frequency.setValueAtTime(freq, start);

    const g = ctx.createGain();
    const peak = idx === notes.length - 1 ? 0.12 : 0.07;
    const dur = idx === notes.length - 1 ? 0.55 : 0.18;
    g.gain.setValueAtTime(0.001, start);
    g.gain.linearRampToValueAtTime(peak, start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  });

  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(isHighRarity ? [24, 30, 40] : 24);
    } catch {
      // ignore
    }
  }
}

export function playDexSelectBlip() {
  const ctx = ensureCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(740, t);
  osc.frequency.exponentialRampToValueAtTime(1110, t + 0.06);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.08, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.09);
}

export function playLockedBump() {
  const ctx = ensureCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = "square";
  osc.frequency.setValueAtTime(160, t);
  osc.frequency.exponentialRampToValueAtTime(110, t + 0.09);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.05, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.11);
}

// Crisp tabletop card deal thump + rising pitch for 5-card deal entrance
export function playCardDealWhoosh(index = 0) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const t = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = "triangle";
  const baseFreq = 190 + index * 28;
  osc.frequency.setValueAtTime(baseFreq * 1.4, t);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, t + 0.075);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.11, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);

  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.09);
}

// Tension drum / rising shimmer played during the brief pause before a UR / Rainbow card flips
export function playRarityChargeCue(isRainbow: boolean) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const t = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = isRainbow ? "sawtooth" : "triangle";
  osc.frequency.setValueAtTime(isRainbow ? 260 : 220, t);
  osc.frequency.exponentialRampToValueAtTime(isRainbow ? 880 : 660, t + (isRainbow ? 0.24 : 0.16));

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1800, t);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.01, t);
  g.gain.linearRampToValueAtTime(0.12, t + (isRainbow ? 0.2 : 0.14));
  g.gain.exponentialRampToValueAtTime(0.001, t + (isRainbow ? 0.27 : 0.19));

  osc.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.28);
}

// Tiered card-flip reveal SFX (N/SR crisp snap -> SSR chime -> UR golden fanfare -> NAUGHTY rainbow symphony)
export function playCardFlipReveal(rarity: "N" | "SR" | "SSR" | "UR" | "NAUGHTY") {
  const ctx = ensureCtx();
  if (!ctx) return;
  const t = ctx.currentTime;

  if (rarity === "N" || rarity === "SR") {
    const notes = rarity === "SR" ? [587.33, 880] : [440, 587.33];
    notes.forEach((freq, idx) => {
      const start = t + idx * 0.045;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.08, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.13);
    });
    return;
  }

  if (rarity === "SSR") {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const start = t + idx * 0.055;
      const osc = ctx.createOscillator();
      osc.type = idx === 3 ? "triangle" : "square";
      osc.frequency.setValueAtTime(freq, start);
      const g = ctx.createGain();
      g.gain.setValueAtTime(idx === 3 ? 0.1 : 0.06, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + (idx === 3 ? 0.34 : 0.14));
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
    return;
  }

  // UR (24K Gold) & NAUGHTY (0.1% Rainbow Secret) dramatic burst!
  const notes =
    rarity === "NAUGHTY"
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0]
      : [440, 554.37, 659.25, 880, 1108.73, 1318.51];

  notes.forEach((freq, idx) => {
    const start = t + idx * 0.065;
    const isLast = idx === notes.length - 1;
    const osc = ctx.createOscillator();
    osc.type = isLast ? "triangle" : "square";
    osc.frequency.setValueAtTime(freq, start);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, start);
    g.gain.linearRampToValueAtTime(isLast ? 0.15 : 0.08, start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, start + (isLast ? 0.65 : 0.2));
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + (isLast ? 0.68 : 0.22));
  });

  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(rarity === "NAUGHTY" ? [30, 35, 45, 35, 70] : [25, 30, 50]);
    } catch {
      // ignore
    }
  }
}
