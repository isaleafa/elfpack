"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SiteShell } from "@/components/SiteShell";
import { FoilPack3D } from "@/components/FoilPack3D";
import { CardSharePanel } from "@/components/CardSharePanel";
import { useLang } from "@/components/LangContext";
import {
  getMbtiProfile,
  HOLIDAY_MBTI_PROFILES,
  isValidMbtiCode,
  MBTI_QUESTIONS,
  scoreHolidayMbti,
  type HolidayMbtiCode,
  type LikertScore,
  type MbtiAxis,
  type MbtiResult,
} from "@/lib/holidayMbti";
import { CARD_ART_VERSION, formatCardArtFilename } from "@/lib/cardArt";
import { dexCardToSeed, getDexCardById, pullDexCard } from "@/lib/cardDex";
import { readDexStore, unlockCardInDex } from "@/lib/collection";
import { trackQuizComplete } from "@/lib/analyticsClient";
import type { CardSeed } from "@/lib/types";

const MBTI_STORAGE_KEY = "elfpack_mbti_v2";

const LIKERT_OPTIONS: {
  value: LikertScore;
  keyHint: string;
  labelZh: string;
  labelEn: string;
  shortZh: string;
  shortEn: string;
  sizeClass: string;
  ringColor: string;
  fillBg: string;
  glow: string;
}[] = [
  {
    value: 2,
    keyHint: "1",
    labelZh: "非常符合",
    labelEn: "Strongly Agree",
    shortZh: "非常符合",
    shortEn: "Strongly",
    sizeClass: "w-13 h-13 sm:w-16 sm:h-16",
    ringColor: "#3ee07f",
    fillBg: "#26b362",
    glow: "0 0 18px rgba(62,224,127,0.45)",
  },
  {
    value: 1,
    keyHint: "2",
    labelZh: "比较符合",
    labelEn: "Agree",
    shortZh: "比较符合",
    shortEn: "Agree",
    sizeClass: "w-11 h-11 sm:w-12 sm:h-12",
    ringColor: "#6ee7a8",
    fillBg: "#34a66a",
    glow: "0 0 14px rgba(110,231,168,0.35)",
  },
  {
    value: 0,
    keyHint: "3",
    labelZh: "看情况",
    labelEn: "Neutral",
    shortZh: "看情况",
    shortEn: "Neutral",
    sizeClass: "w-9 h-9 sm:w-10 sm:h-10",
    ringColor: "#9bb3a7",
    fillBg: "#5d7469",
    glow: "0 0 12px rgba(155,179,167,0.35)",
  },
  {
    value: -1,
    keyHint: "4",
    labelZh: "比较不符",
    labelEn: "Disagree",
    shortZh: "比较不符",
    shortEn: "Disagree",
    sizeClass: "w-11 h-11 sm:w-12 sm:h-12",
    ringColor: "#f87171",
    fillBg: "#c94949",
    glow: "0 0 14px rgba(248,113,113,0.35)",
  },
  {
    value: -2,
    keyHint: "5",
    labelZh: "完全不符",
    labelEn: "Strongly Disagree",
    shortZh: "完全不符",
    shortEn: "No Way",
    sizeClass: "w-13 h-13 sm:w-16 sm:h-16",
    ringColor: "#e63946",
    fillBg: "#c82834",
    glow: "0 0 18px rgba(230,57,70,0.45)",
  },
];

const AXIS_BADGE: Record<MbtiAxis, { zh: string; en: string }> = {
  CP: { zh: "氛围维度 · 宅家 vs 狂欢", en: "VIBE AXIS · COZY vs PARTY" },
  WK: { zh: "风格维度 · 走心 vs 整活", en: "STYLE AXIS · WARM vs CHAOS" },
  EL: { zh: "节奏维度 · 提前 vs 压哨", en: "PACE AXIS · EARLY vs CLUTCH" },
  GM: { zh: "偏好维度 · 好物 vs 体验", en: "JOY AXIS · GIFT vs MEMORY" },
};

function cryptoEntropy(): string {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}-${performance.now()}`;
}

interface StoredMbti {
  answers: Record<string, LikertScore>;
  savedAt: number;
}

function isValidLikertScore(v: unknown): v is LikertScore {
  return v === -2 || v === -1 || v === 0 || v === 1 || v === 2;
}

function readStoredMbti(): Record<string, LikertScore> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(MBTI_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredMbti;
    if (!parsed || typeof parsed.answers !== "object") return null;
    const valid: Record<string, LikertScore> = {};
    for (const q of MBTI_QUESTIONS) {
      const val = parsed.answers[q.id];
      if (!isValidLikertScore(val)) return null;
      valid[q.id] = val;
    }
    return valid;
  } catch {
    return null;
  }
}

function writeStoredMbti(answers: Record<string, LikertScore>) {
  if (typeof window === "undefined") return;
  try {
    const payload: StoredMbti = { answers, savedAt: Date.now() };
    window.localStorage.setItem(MBTI_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

function QuizInner() {
  const { lang } = useLang();
  const isZh = lang === "zh";
  const searchParams = useSearchParams();
  const refParam = searchParams.get("ref")?.toUpperCase() ?? null;
  const refCode: HolidayMbtiCode | null = isValidMbtiCode(refParam) ? refParam : null;
  const refProfile = refCode ? HOLIDAY_MBTI_PROFILES[refCode] : null;

  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, LikertScore>>({});
  const [result, setResult] = useState<MbtiResult | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Poster & sharing UI
  const [showLongPressPoster, setShowLongPressPoster] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [manualShareUrl, setManualShareUrl] = useState<string | null>(null);

  // Bonus 3D Pack reward state
  const [bonusPackOpen, setBonusPackOpen] = useState(false);
  const [bonusSeed, setBonusSeed] = useState<CardSeed>(() => dexCardToSeed(getDexCardById(1)));
  const [bonusUnlocked, setBonusUnlocked] = useState(false);
  const [dexNotice, setDexNotice] = useState<{
    isNew: boolean;
    count: number;
    totalUnlocked: number;
  } | null>(null);

  // Restore saved MBTI result unless user arrived via a friend's ?ref= comparison link
  useEffect(() => {
    const saved = readStoredMbti();
    if (saved && !refCode) {
      setAnswers(saved);
      setResult(scoreHolidayMbti(saved));
    }
    setHydrated(true);
  }, [refCode]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const rollBonusPack = useCallback(() => {
    const ownedIds = new Set(Object.keys(readDexStore()).map(Number));
    const card = pullDexCard(null, cryptoEntropy(), ownedIds);
    setBonusSeed(dexCardToSeed(card));
    setBonusUnlocked(false);
    setDexNotice(null);
  }, []);

  const handleOpenBonusPack = () => {
    rollBonusPack();
    setBonusPackOpen(true);
  };

  const handleRate = useCallback(
    (score: LikertScore) => {
      const q = MBTI_QUESTIONS[stepIndex];
      if (!q) return;
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);

      const nextAnswers: Record<string, LikertScore> = { ...answers, [q.id]: score };
      setAnswers(nextAnswers);

      advanceTimerRef.current = setTimeout(() => {
        if (stepIndex + 1 < MBTI_QUESTIONS.length) {
          setStepIndex((i) => Math.min(MBTI_QUESTIONS.length - 1, i + 1));
        } else {
          writeStoredMbti(nextAnswers);
          const scored = scoreHolidayMbti(nextAnswers);
          setResult(scored);
          trackQuizComplete(scored.code);
          setShowLongPressPoster(false);
          setCopyFeedback(null);
          setManualShareUrl(null);
        }
      }, 150);
    },
    [answers, stepIndex]
  );

  // Keyboard shortcuts during quiz (1..5 for +2..−2, Backspace to go back)
  useEffect(() => {
    if (result) return;
    const keyMap: Record<string, LikertScore> = {
      "1": 2,
      "2": 1,
      "3": 0,
      "4": -1,
      "5": -2,
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key in keyMap) {
        e.preventDefault();
        handleRate(keyMap[e.key]!);
      } else if (e.key === "Backspace" && stepIndex > 0) {
        e.preventDefault();
        if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
        setStepIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [result, stepIndex, handleRate]);

  const handleRetake = () => {
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    setAnswers({});
    setStepIndex(0);
    setResult(null);
    setBonusPackOpen(false);
    setShowLongPressPoster(false);
    setCopyFeedback(null);
    setManualShareUrl(null);
  };

  const posterUrl = useMemo(() => {
    if (!result) return "";
    const [cp, wk, el, gm] = result.axes;
    return `/api/mbti-png/${result.code}-${lang}-${cp.leftPct}-${wk.leftPct}-${el.leftPct}-${gm.leftPct}-v${CARD_ART_VERSION}.png`;
  }, [result, lang]);

  const handleCopyFriendLink = async () => {
    if (!result || typeof window === "undefined") return;
    const url = `${window.location.origin}/quiz?ref=${result.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopyFeedback(
        isZh
          ? "已复制好友合拍链接！发给 TA 测测你们合不合拍"
          : "Friend compare link copied! Send it to check your vibe match."
      );
      setManualShareUrl(null);
    } catch {
      setManualShareUrl(url);
      setCopyFeedback(isZh ? "请手动复制下方链接：" : "Copy the link below:");
    }
  };

  const compatibilityInfo = useMemo(() => {
    if (!result || !refProfile) return null;
    const mine = result.profile;
    if (mine.code === refProfile.code) {
      return {
        badge: isZh ? "✨ 100% 同频圣诞灵魂" : "✨ 100% TWIN HOLIDAY SOUL",
        accent: "#f2c14e",
        desc: isZh
          ? `你们俩竟然都是 ${mine.code}（${mine.nameZh}）！连过节节奏、送礼直觉和冬日快乐开关都完全一致。`
          : `You are both ${mine.code} (${mine.nameEn})! Same festive pace, same energy, zero awkward vibes.`,
      };
    }
    if (mine.bestMatchCode === refProfile.code || refProfile.bestMatchCode === mine.code) {
      return {
        badge: isZh ? "★ 天作之合圣诞搭子" : "★ ULTIMATE HOLIDAY MATCH",
        accent: "#3ee07f",
        desc: isZh
          ? `${mine.code} × ${refProfile.code} 是官方认证的最佳圣诞拍档！一个刚好补足另一个的冬日小缺口，今年一起过节稳赢。`
          : `${mine.code} × ${refProfile.code} is a certified dream-team holiday pairing—effortless chemistry all December!`,
      };
    }
    if (mine.chaosRivalCode === refProfile.code || refProfile.chaosRivalCode === mine.code) {
      return {
        badge: isZh ? "⚡ 欢喜冤家整活组合" : "⚡ CHAOS RIVAL DUO",
        accent: "#ff6b81",
        desc: isZh
          ? `${mine.code} 撞上 ${refProfile.code}，绝对是最有戏剧张力的欢喜冤家！反差感拉满，凑一桌聊天能笑到明年。`
          : `${mine.code} meets ${refProfile.code}—maximum comedic contrast! Put you two at the same table and chaos ensues.`,
      };
    }
    let shared = 0;
    for (let i = 0; i < 4; i++) {
      if (mine.code[i] === refProfile.code[i]) shared++;
    }
    const pct = 55 + shared * 12;
    return {
      badge: isZh ? `🎄 合拍指数 ${pct}%` : `🎄 ${pct}% VIBE MATCH`,
      accent: "#56cfe1",
      desc: isZh
        ? `你们在 ${shared}/4 个圣诞维度高度合拍，其余维度正好互补，交换礼物时很容易制造意想不到的惊喜！`
        : `You share ${shared}/4 holiday traits while complementing each other on the rest—great gift-exchange chemistry!`,
    };
  }, [result, refProfile, isZh]);

  const currentQ = MBTI_QUESTIONS[stepIndex];
  const currentAnswer = currentQ ? answers[currentQ.id] : undefined;
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount >= MBTI_QUESTIONS.length;

  return (
    <SiteShell>
      {/* Friend Ref Challenge Banner */}
      {refProfile && !result && (
        <div className="mb-6 px-panel rounded-xl p-4 border-[#f2c14e]/60 flex items-center gap-4">
          <img
            src={`/cards/${formatCardArtFilename(refProfile.signatureCardId)}`}
            alt={refProfile.code}
            className="w-16 h-12 object-cover rounded border-2 border-[#f2c14e] shrink-0"
            style={{ imageRendering: "pixelated" }}
          />
          <div className="min-w-0">
            <div className="font-arcade text-[10px] font-black text-[#f2c14e]">
              {isZh ? "好友发来合拍度挑战" : "FRIEND VIBE CHALLENGE"}
            </div>
            <p className="text-xs sm:text-sm text-[#f7f1e1] mt-0.5">
              {isZh
                ? `好友测出是【${refProfile.code} · ${refProfile.nameZh}】，做完 16 题综合评分测测你们合不合拍！`
                : `Your friend got [${refProfile.code} · ${refProfile.nameEn}]. Complete the 16-statement test to check your match!`}
            </p>
          </div>
        </div>
      )}

      {!hydrated ? (
        <div className="px-panel rounded-2xl p-10 text-center font-arcade text-xs text-[#8fc4aa]">
          LOADING HOLIDAY MBTI...
        </div>
      ) : !result ? (
        /* ================== 16-QUESTION LIKERT QUIZ FLOW ================== */
        <section className="max-w-2xl mx-auto">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-arcade text-[10px] font-black tracking-[0.12em] text-[#f2c14e]">
                {isZh ? "2026 圣诞 MBTI · 16 题综合评分" : "2026 HOLIDAY MBTI · 16-ITEM LIKERT SCALE"}
              </div>
              <h1 className="text-xl sm:text-2xl text-[#f7f1e1] mt-1 px-heading">
                {isZh ? "测出你的圣诞灵魂倾向" : "Measure Your Holiday Personality"}
              </h1>
            </div>
            <div className="font-arcade text-xs font-black px-3 py-1.5 bg-[#10271d] border border-[#2c5e47] text-[#3ee07f] rounded shrink-0">
              {stepIndex + 1} / {MBTI_QUESTIONS.length}
            </div>
          </div>

          {/* 16-Step Pixel Progress Bar */}
          <div className="grid grid-cols-16 gap-1 mb-6">
            {MBTI_QUESTIONS.map((q, idx) => {
              const isDone = answers[q.id] !== undefined;
              const isCurrent = idx === stepIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  title={`Q${idx + 1}`}
                  disabled={!isDone && idx > answeredCount}
                  onClick={() => {
                    if (isDone || idx <= answeredCount) {
                      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
                      setStepIndex(idx);
                    }
                  }}
                  className={`h-2.5 border border-[#0b0f0d] transition-all cursor-pointer disabled:cursor-default ${
                    isCurrent
                      ? "bg-[#f2c14e] scale-y-125"
                      : isDone
                        ? "bg-[#3ee07f]"
                        : "bg-[#152c21]"
                  }`}
                />
              );
            })}
          </div>

          {/* Statement + 5-Point Classic MBTI Circle Scale Card */}
          <div className="px-panel rounded-2xl p-6 sm:p-8 space-y-7">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-arcade text-[10px] font-bold px-2.5 py-1 bg-[#0e2219] border border-[#254d3a] text-[#86efac]">
                {isZh ? AXIS_BADGE[currentQ.axis].zh : AXIS_BADGE[currentQ.axis].en}
              </span>
              <span className="font-arcade text-[10px] text-[#7ca390]">
                Q{String(stepIndex + 1).padStart(2, "0")} / 16
              </span>
            </div>

            <div className="text-center space-y-3 py-2">
              <div className="text-4xl leading-none">{currentQ.emoji}</div>
              <h2 className="text-lg sm:text-2xl font-black text-[#f7f1e1] leading-relaxed max-w-xl mx-auto">
                {isZh ? `「${currentQ.statementZh}」` : `"${currentQ.statementEn}"`}
              </h2>
            </div>

            {/* 5-Point Glowing Circle Scale (Agree <-- Neutral --> Disagree) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-black tracking-wide px-1">
                <span className="text-[#3ee07f]">
                  {isZh ? "← 非常符合我" : "← STRONGLY AGREE"}
                </span>
                <span className="text-[#e63946]">
                  {isZh ? "完全不符合 →" : "STRONGLY DISAGREE →"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 sm:gap-4 px-1 py-2">
                {LIKERT_OPTIONS.map((opt) => {
                  const selected = currentAnswer === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleRate(opt.value)}
                      className="flex flex-col items-center gap-2 group cursor-pointer focus:outline-none flex-1"
                    >
                      <span
                        className={`${opt.sizeClass} rounded-full border-[3px] flex items-center justify-center transition-all duration-150 group-hover:scale-110 group-active:scale-95`}
                        style={{
                          borderColor: opt.ringColor,
                          backgroundColor: selected ? opt.fillBg : "rgba(10, 22, 17, 0.85)",
                          boxShadow: selected ? opt.glow : "none",
                        }}
                      >
                        <span
                          className={`font-arcade text-xs sm:text-sm font-black transition-colors ${
                            selected ? "text-[#0b0f0d]" : "text-[#a4c4b4] group-hover:text-[#f7f1e1]"
                          }`}
                        >
                          {selected ? "✓" : opt.keyHint}
                        </span>
                      </span>
                      <span
                        className={`text-[11px] sm:text-xs font-bold leading-tight text-center transition-colors ${
                          selected ? "text-[#f2c14e]" : "text-[#8eb2a0] group-hover:text-[#f7f1e1]"
                        }`}
                      >
                        {isZh ? opt.shortZh : opt.shortEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#1e3a2d] text-xs text-[#7ca390]">
              <button
                type="button"
                disabled={stepIndex === 0}
                onClick={() => {
                  if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
                  setStepIndex((i) => Math.max(0, i - 1));
                }}
                className="font-arcade text-xs hover:text-[#f2c14e] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                ← {isZh ? "上一题" : "PREV"}
              </button>

              {allAnswered ? (
                <button
                  type="button"
                  onClick={() => {
                    writeStoredMbti(answers);
                    const scored = scoreHolidayMbti(answers);
                    setResult(scored);
                    trackQuizComplete(scored.code);
                  }}
                  className="px-btn px-btn-gold text-xs px-3.5 py-1.5"
                >
                  {isZh ? "查看综合诊断 →" : "VIEW RESULT →"}
                </button>
              ) : (
                <span className="font-arcade text-xs text-right">
                  {isZh ? "点选自动下一题 · 键盘 1–5 快选" : "AUTO-ADVANCE · KEYS 1–5"}
                </span>
              )}
            </div>
          </div>
        </section>
      ) : (
        /* ================== RESULT & BONUS PACK VIEW ================== */
        <section className="space-y-7 max-w-4xl mx-auto">
          {/* Compatibility Banner (if opened via ?ref=CODE) */}
          {compatibilityInfo && refProfile && (
            <div
              className="px-panel rounded-xl p-5 border-2"
              style={{ borderColor: compatibilityInfo.accent }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div
                    className="font-arcade text-xs font-black"
                    style={{ color: compatibilityInfo.accent }}
                  >
                    {compatibilityInfo.badge}
                  </div>
                  <p className="text-sm text-[#f7f1e1] mt-1.5 leading-relaxed">
                    {compatibilityInfo.desc}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 font-arcade text-xs font-black text-[#f7f1e1]">
                  <span className="px-2.5 py-1 bg-[#10271d] border border-[#2c5e47]">
                    {result.code}
                  </span>
                  <span className="text-[#f2c14e]">×</span>
                  <span className="px-2.5 py-1 bg-[#10271d] border border-[#2c5e47]">
                    {refProfile.code}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Main Diagnostic Result Card */}
          <div className="px-panel rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row gap-6 items-start">
              {/* Signature Pixel Portrait */}
              <div className="w-full md:w-[250px] shrink-0">
                <div
                  className="aspect-[4/3] w-full rounded-xl overflow-hidden border-[3px] bg-[#0b1510]"
                  style={{ borderColor: result.profile.accentHex }}
                >
                  <img
                    src={`/cards/${formatCardArtFilename(result.profile.signatureCardId)}`}
                    alt={result.profile.nameEn}
                    className="w-full h-full object-cover"
                    style={{ imageRendering: "pixelated" }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between font-arcade text-[10px] text-[#8fc4aa]">
                  <span>
                    {isZh
                      ? `专属图腾 #${String(result.profile.signatureCardId).padStart(3, "0")}`
                      : `TOTEM #${String(result.profile.signatureCardId).padStart(3, "0")}`}
                  </span>
                  <span style={{ color: result.profile.accentHex }}>2026 HOLIDAY MBTI</span>
                </div>
              </div>

              {/* Identity & Description */}
              <div className="flex-1 min-w-0 space-y-3.5">
                <div className="flex items-center gap-3 flex-wrap">
                  <span
                    className="font-arcade text-2xl sm:text-3xl font-black px-3.5 py-1 bg-[#0a1410] border-2 tracking-[0.14em]"
                    style={{
                      color: result.profile.accentHex,
                      borderColor: result.profile.accentHex,
                    }}
                  >
                    {result.code}
                  </span>
                  <div>
                    <h1 className="text-2xl sm:text-3xl text-[#f7f1e1] leading-tight px-heading">
                      {isZh ? result.profile.nameZh : result.profile.nameEn}
                    </h1>
                    <div className="text-xs sm:text-sm text-[#9ec0af] mt-0.5">
                      {isZh ? result.profile.taglineZh : result.profile.taglineEn}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(isZh ? result.profile.tagsZh : result.profile.tagsEn).map((tag) => (
                    <span
                      key={tag}
                      className="font-arcade text-xs font-bold px-2.5 py-1 bg-[#112a1f] border border-[#2d6249] text-[#86efac]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <p className="text-sm sm:text-base text-[#e9e3d4] leading-relaxed">
                  {isZh ? result.profile.descZh : result.profile.descEn}
                </p>

                <div className="bg-[#0d1f17] border border-[#244a38] rounded-lg px-3.5 py-2.5 text-xs sm:text-sm text-[#86efac]">
                  ✦ {isZh ? result.profile.vibeTipZh : result.profile.vibeTipEn}
                </div>
              </div>
            </div>

            {/* 4-Axis Energy Bars (Continuous Weighted Likert Spectrum) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#1e3a2d]">
              {result.axes.map((ax, i) => {
                const colors = ["#d93829", "#e84a7f", "#3ee07f", "#f2c14e"];
                const col = colors[i];
                const leftWins = ax.leftPct >= ax.rightPct;
                return (
                  <div
                    key={ax.axis}
                    className="bg-[#0c1b15] border border-[#1f3e30] rounded-xl p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className={leftWins ? "text-[#f7f1e1]" : "text-[#6f9282]"}>
                        {ax.leftLetter} · {isZh ? ax.leftLabelZh : ax.leftLabelEn} {ax.leftPct}%
                      </span>
                      <span className={!leftWins ? "text-[#f7f1e1]" : "text-[#6f9282]"}>
                        {ax.rightPct}% {isZh ? ax.rightLabelZh : ax.rightLabelEn} · {ax.rightLetter}
                      </span>
                    </div>
                    <div className="grid grid-cols-12 gap-1 bg-[#08120e] border border-[#214233] p-1">
                      {Array.from({ length: 12 }).map((_, segIdx) => {
                        const split = Math.round((ax.leftPct / 100) * 12);
                        const lit = leftWins ? segIdx < split : segIdx >= split;
                        return (
                          <div
                            key={segIdx}
                            className="h-2.5"
                            style={{ background: lit ? col : "#172e24" }}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Best Buddy & Chaos Rival */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {[
                {
                  kind: isZh ? "★ 最佳圣诞搭子" : "★ BEST HOLIDAY BUDDY",
                  accent: "#3ee07f",
                  other: getMbtiProfile(result.profile.bestMatchCode),
                },
                {
                  kind: isZh ? "⚡ 欢喜整活冤家" : "⚡ CHAOS RIVAL",
                  accent: "#ff6b81",
                  other: getMbtiProfile(result.profile.chaosRivalCode),
                },
              ].map((item) => (
                <div
                  key={item.kind}
                  className="bg-[#0d1f18] border border-[#224535] rounded-xl p-3.5 flex items-center gap-3.5"
                >
                  <img
                    src={`/cards/${formatCardArtFilename(item.other.signatureCardId)}`}
                    alt={item.other.code}
                    className="w-16 h-12 object-cover rounded border-2 shrink-0"
                    style={{ borderColor: item.accent, imageRendering: "pixelated" }}
                  />
                  <div className="min-w-0">
                    <div className="font-arcade text-[10px] font-black" style={{ color: item.accent }}>
                      {item.kind}
                    </div>
                    <div className="text-sm font-black text-[#f7f1e1] mt-0.5 truncate">
                      {item.other.code} · {isZh ? item.other.nameZh : item.other.nameEn}
                    </div>
                    <div className="text-xs text-[#8fb6a3] truncate">
                      {isZh ? item.other.taglineZh : item.other.taglineEn}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Share / Download Action Bar */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#1e3a2d]">
              <a
                href={posterUrl}
                download={`elfpack-mbti-${result.code}-${lang}.png`}
                className="px-btn px-btn-gold text-xs px-4 py-2.5"
              >
                ↓ {isZh ? "下载 750×1050 诊断海报" : "Download Poster PNG"}
              </a>

              <button
                type="button"
                onClick={() => setShowLongPressPoster((v) => !v)}
                className="px-btn px-btn-dark text-xs px-4 py-2.5"
              >
                🖼️{" "}
                {showLongPressPoster
                  ? isZh
                    ? "收起海报预览"
                    : "Hide Poster"
                  : isZh
                    ? "微信长按存图版"
                    : "Preview / Save Poster"}
              </button>

              <button
                type="button"
                onClick={handleCopyFriendLink}
                className="px-btn px-btn-red text-xs px-4 py-2.5"
              >
                🔗 {isZh ? "复制好友合拍链接" : "Copy Friend Match Link"}
              </button>

              <button
                type="button"
                onClick={handleRetake}
                className="px-btn px-btn-dark text-xs px-3.5 py-2.5 ml-auto"
              >
                ↻ {isZh ? "重测一遍" : "Retake"}
              </button>
            </div>

            {copyFeedback && (
              <div className="bg-[#0e241b] border border-[#2e674d] rounded-lg px-3.5 py-2.5 text-xs text-[#86efac] space-y-2">
                <div>{copyFeedback}</div>
                {manualShareUrl && (
                  <input
                    type="text"
                    readOnly
                    value={manualShareUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full bg-[#091510] border border-[#2b5b44] rounded px-2.5 py-1.5 font-arcade text-xs text-[#f7f1e1]"
                  />
                )}
              </div>
            )}

            {showLongPressPoster && (
              <div className="pt-2 flex flex-col items-center gap-2">
                <div className="font-arcade text-xs text-[#f2c14e]">
                  {isZh
                    ? "手机端长按下方海报即可直接保存到相册"
                    : "Long-press the poster below on mobile to save"}
                </div>
                <img
                  src={posterUrl}
                  alt={`Holiday MBTI ${result.code}`}
                  className="w-full max-w-[380px] rounded-xl border-2 border-[#f2c14e]/60 shadow-2xl"
                />
              </div>
            )}
          </div>

          {/* Seamless Bridge to Pillar #2: Claim Free 3D Foil Pack */}
          <div className="px-panel rounded-2xl p-6 sm:p-7 border-[#f2c14e]/55 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="font-arcade text-[10px] font-black text-[#f2c14e] tracking-[0.12em]">
                  BONUS REWARD // 100-CARD DEX
                </div>
                <h2 className="text-lg sm:text-xl font-black text-[#f7f1e1] mt-1">
                  {isZh
                    ? "🎁 领取你的圣诞人格专属 3D 卡包"
                    : "🎁 Claim Your Holiday MBTI 3D Foil Pack"}
                </h2>
                <p className="text-xs sm:text-sm text-[#9ec0af] mt-1">
                  {isZh
                    ? "测完人格送你一包 3D 复古像素卡包：亲手撕开自动入库百卡图鉴，抽到重复卡还能转赠好友！"
                    : "Hand-tear a celebratory 3D booster pack to unlock a card into your 100-Card Dex!"}
                </p>
              </div>
              {!bonusPackOpen && (
                <button
                  type="button"
                  onClick={handleOpenBonusPack}
                  className="px-btn px-btn-gold text-xs sm:text-sm px-5 py-3 shrink-0"
                >
                  ✦ {isZh ? "立即领包手撕" : "OPEN 3D PACK"}
                </button>
              )}
            </div>

            {bonusPackOpen && (
              <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-5 items-start">
                <FoilPack3D
                  cardSeed={bonusSeed}
                  lang={lang}
                  height={460}
                  onUnlocked={() => {
                    if (bonusUnlocked) return;
                    const res = unlockCardInDex(bonusSeed.cardId, "solo");
                    setDexNotice(res);
                    setBonusUnlocked(true);
                  }}
                  unlockBadgeText={
                    dexNotice
                      ? dexNotice.isNew
                        ? isZh
                          ? `★ 新卡入库图鉴 (${dexNotice.totalUnlocked}/100) ★`
                          : `★ NEW DEX ENTRY (${dexNotice.totalUnlocked}/100) ★`
                        : isZh
                          ? `已拥有 ×${dexNotice.count} · 可在图鉴赠送好友`
                          : `DUPLICATE ×${dexNotice.count} · GIFTABLE IN DEX`
                      : null
                  }
                  isNewUnlock={Boolean(dexNotice?.isNew)}
                  showNewPackButton
                  onRequestNewPack={rollBonusPack}
                />

                <div className="space-y-4">
                  {bonusUnlocked ? (
                    <CardSharePanel cardSeed={bonusSeed} lang={lang} />
                  ) : (
                    <div className="bg-[#0d1f18] border border-[#224535] rounded-xl p-5 space-y-3">
                      <div className="font-arcade text-xs font-black text-[#f2c14e]">
                        {isZh ? "手撕提示" : "HOW TO RIP"}
                      </div>
                      <p className="text-xs sm:text-sm text-[#b7d3c4] leading-relaxed">
                        {isZh
                          ? "沿卡包顶部的金色虚线拖动，或点击「一键拆包」。抽到的卡片会自动存入图鉴。"
                          : "Drag along the gold seam or select Open Pack. Your card is added to the Dex automatically."}
                      </p>
                      <Link href="/dex" className="px-btn px-btn-dark text-xs px-4 py-2 inline-flex">
                        📖 {isZh ? "去逛百卡图鉴" : "Browse 100-Card Dex"}
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </SiteShell>
  );
}

export default function QuizPage() {
  return (
    <Suspense
      fallback={
        <SiteShell>
          <div className="px-panel rounded-2xl p-10 text-center font-arcade text-xs text-[#8fc4aa]">
            LOADING HOLIDAY MBTI...
          </div>
        </SiteShell>
      }
    >
      <QuizInner />
    </Suspense>
  );
}
