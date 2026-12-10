"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";
import { useLang } from "@/components/LangContext";
import { getDexCardById } from "@/lib/cardDex";
import { RARITY_LABELS } from "@/lib/cards";
import { HOLIDAY_MBTI_PROFILES, type HolidayMbtiCode } from "@/lib/holidayMbti";
import type { LiveMetricsResponse, Rarity } from "@/lib/types";

const RARITY_ORDER: Rarity[] = ["NAUGHTY", "UR", "SSR", "SR", "N"];

const RARITY_BAR_STYLE: Record<Rarity, { bar: string; badge: string }> = {
  NAUGHTY: {
    bar: "linear-gradient(90deg, #ff4d6d, #ffb703, #2ce8a2, #38bdf8, #a855f7)",
    badge: "bg-gradient-to-r from-[#ff4d6d] via-[#f5c542] to-[#38bdf8] text-[#0b0f0d]",
  },
  UR: {
    bar: "linear-gradient(90deg, #d99816, #fff2a6, #f5c542)",
    badge: "bg-[#f5c542] text-[#140e02]",
  },
  SSR: {
    bar: "linear-gradient(90deg, #d97254, #ffd3c6, #f4a28c)",
    badge: "bg-[#f4a28c] text-[#140908]",
  },
  SR: {
    bar: "linear-gradient(90deg, #64748b, #e2e8f0, #94a3b8)",
    badge: "bg-[#cbd5e1] text-[#0f172a]",
  },
  N: {
    bar: "linear-gradient(90deg, #8c4e22, #e8b080, #c87d4b)",
    badge: "bg-[#c87d4b] text-[#fff8f0]",
  },
};

function formatTimeShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export default function LivePage() {
  const { lang } = useLang();
  const isZh = lang === "zh";
  const [data, setData] = useState<LiveMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchLive = useCallback(async () => {
    try {
      const res = await fetch("/api/live", { cache: "no-store" });
      if (!res.ok) throw new Error("failed");
      const json: LiveMetricsResponse = await res.json();
      setData(json);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLive();
    const id = window.setInterval(() => void fetchLive(), 30_000);
    return () => window.clearInterval(id);
  }, [fetchLive]);

  const claimRate =
    data && data.giftsCreated > 0
      ? Math.round((data.giftsClaimed / data.giftsCreated) * 100)
      : 0;

  const analytics = data?.analytics;
  const totalRarityCards = analytics
    ? RARITY_ORDER.reduce((sum, r) => sum + (analytics.rarityCounts[r] ?? 0), 0)
    : 0;

  const topMbti = analytics
    ? Object.entries(analytics.mbtiCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
    : [];

  return (
    <SiteShell>
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <div className="inline-flex items-center gap-2 font-arcade text-[10px] tracking-widest text-[#3ee07f]">
              <span className="w-2 h-2 rounded-full bg-[#3ee07f] animate-led" />
              <span>ELFPACK 2026 · LIVE TELEMETRY &amp; ANALYTICS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl text-[#f7f1e1] mt-1 px-heading">
              {isZh ? "全站实时使用与抽卡看板" : "Live Usage & Pull Analytics"}
            </h1>
            <p className="text-xs sm:text-sm text-[#9ec0af] mt-1">
              {isZh
                ? "轻量级匿名聚合统计（仅记录匿名访客去重哈希与事件计数，不收集 IP 或个人隐私；每 30 秒自动刷新）。"
                : "Lightweight anonymous aggregate telemetry (zero PII or IP storage; auto-refreshes every 30s)."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchLive()}
              className="px-btn px-btn-dark text-xs px-3.5 py-2"
            >
              ↻ {isZh ? "刷新" : "REFRESH"}
            </button>
            <Link href="/" className="px-btn px-btn-gold text-xs px-4 py-2">
              ✦ {isZh ? "回去撕一包" : "RIP A PACK"}
            </Link>
          </div>
        </div>

        {error && (
          <div className="px-panel rounded-xl p-5 text-sm text-[#ffb6cf]">
            {isZh ? "暂时无法读取实时统计，请稍后刷新。" : "Unable to load live metrics right now."}
          </div>
        )}

        {loading && !data && (
          <div className="px-panel rounded-xl p-8 text-center font-arcade text-xs text-[#f2c14e]">
            {isZh ? "✦ 正在加载实时数据... ✦" : "✦ LOADING LIVE METRICS... ✦"}
          </div>
        )}

        {data && analytics && (
          <>
            {/* Top 4 Core KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="px-panel rounded-xl p-4 sm:p-5 space-y-1">
                <div className="font-arcade text-[10px] text-[#8fb6a3]">
                  {isZh ? "今日访客 UV / 累计" : "TODAY UV / TOTAL"}
                </div>
                <div className="font-arcade text-2xl sm:text-3xl font-black text-[#3ee07f]">
                  {analytics.todayUniqueVisitors}
                  <span className="text-sm font-bold text-[#7da792] ml-1.5">
                    / {analytics.uniqueVisitorsTotal}
                  </span>
                </div>
                <div className="font-arcade text-[10px] text-[#7ca390]">
                  {analytics.todayDate}
                </div>
              </div>

              <div className="px-panel rounded-xl p-4 sm:p-5 space-y-1">
                <div className="font-arcade text-[10px] text-[#8fb6a3]">
                  {isZh ? "今日浏览 PV / 累计" : "TODAY PV / TOTAL"}
                </div>
                <div className="font-arcade text-2xl sm:text-3xl font-black text-[#56cfe1]">
                  {analytics.todayPageViews}
                  <span className="text-sm font-bold text-[#7da792] ml-1.5">
                    / {analytics.totalPageViews}
                  </span>
                </div>
                <div className="font-arcade text-[10px] text-[#7ca390]">
                  {isZh ? "不含 /live 自身访问" : "Excludes /live views"}
                </div>
              </div>

              <div className="px-panel rounded-xl p-4 sm:p-5 space-y-1">
                <div className="font-arcade text-[10px] text-[#8fb6a3]">
                  {isZh ? "累计抽卡总张数" : "TOTAL CARDS DRAWN"}
                </div>
                <div className="font-arcade text-2xl sm:text-3xl font-black text-[#f2c14e]">
                  {analytics.totalCardsDrawn}
                </div>
                <div className="font-arcade text-[10px] text-[#c7b37a]">
                  {isZh
                    ? `单抽 ${analytics.singleDraws} · 五连 ${analytics.fiveDraws}`
                    : `1× ${analytics.singleDraws} · 5× ${analytics.fiveDraws}`}
                </div>
              </div>

              <div className="px-panel rounded-xl p-4 sm:p-5 space-y-1">
                <div className="font-arcade text-[10px] text-[#8fb6a3]">
                  {isZh ? "圣诞人格完测人数" : "QUIZ COMPLETIONS"}
                </div>
                <div className="font-arcade text-2xl sm:text-3xl font-black text-[#f4a28c]">
                  {analytics.quizCompleted}
                </div>
                <div className="font-arcade text-[10px] text-[#9ec0af]">
                  {isZh ? "16 型圣诞人格诊断" : "16 Holiday MBTI"}
                </div>
              </div>
            </div>

            {/* Rarity Drop Distribution + Recent Rare Drops */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="px-panel rounded-xl p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-arcade text-xs font-black tracking-wider text-[#f2c14e]">
                    {isZh ? "全站五阶出货分布" : "GLOBAL RARITY BREAKDOWN"}
                  </h2>
                  <span className="font-arcade text-[10px] text-[#8fb6a3]">
                    {totalRarityCards} {isZh ? "张" : "CARDS"}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {RARITY_ORDER.map((r) => {
                    const count = analytics.rarityCounts[r] ?? 0;
                    const pct = totalRarityCards > 0 ? (count / totalRarityCards) * 100 : 0;
                    const label = RARITY_LABELS[r];
                    return (
                      <div key={r} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span
                            className={`font-arcade text-[10px] font-black px-1.5 py-0.5 border border-[#070c09] ${RARITY_BAR_STYLE[r].badge}`}
                          >
                            {isZh ? label.zh : label.en}
                          </span>
                          <span className="font-arcade text-[11px] font-bold text-[#f7f1e1]">
                            {count}{" "}
                            <span className="text-[#8fb6a3]">({pct.toFixed(1)}%)</span>
                          </span>
                        </div>
                        <div className="h-2.5 rounded-sm bg-[#0c1d16] border border-[#1f3b2e] overflow-hidden">
                          <div
                            className="h-full transition-all duration-300"
                            style={{
                              width: `${Math.max(count > 0 ? 2 : 0, Math.min(100, pct))}%`,
                              background: RARITY_BAR_STYLE[r].bar,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="px-panel rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-arcade text-xs font-black tracking-wider text-[#f2c14e]">
                    {isZh ? "近期欧皇出货播报 (SSR+)" : "RECENT RARE DROPS (SSR+)"}
                  </h2>
                  <span className="font-arcade text-[10px] text-[#8fb6a3]">
                    {isZh ? "最新 15 条" : "LAST 15"}
                  </span>
                </div>

                {analytics.recentRareDrops.length === 0 ? (
                  <div className="py-8 text-center font-arcade text-xs text-[#6f9784]">
                    {isZh ? "等待第一位欧皇抽出 SSR / UR / 0.1% 彩虹卡..." : "Waiting for the first SSR / UR / Rainbow pull..."}
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-[245px] overflow-y-auto pr-1">
                    {analytics.recentRareDrops.map((drop, idx) => {
                      const card = getDexCardById(drop.cardId);
                      const label = RARITY_LABELS[drop.rarity];
                      return (
                        <div
                          key={`${drop.at}-${drop.cardId}-${idx}`}
                          className="flex items-center justify-between gap-2 rounded-lg bg-[#0b1b14] border border-[#1d392c] px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`shrink-0 font-arcade text-[9px] font-black px-1.5 py-0.5 border border-[#070c09] ${RARITY_BAR_STYLE[drop.rarity].badge}`}
                            >
                              {isZh ? label.zh : label.en}
                            </span>
                            <span className="font-bold text-[#f7f1e1] truncate">
                              {isZh ? card.nameZh : card.nameEn}
                            </span>
                          </div>
                          <span className="font-arcade text-[10px] text-[#7ca390] shrink-0">
                            {formatTimeShort(drop.at)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Daily Trend + MBTI Distribution */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="px-panel rounded-xl p-5 space-y-3">
                <h2 className="font-arcade text-xs font-black tracking-wider text-[#f2c14e]">
                  {isZh ? "每日趋势（近 14 天 · 北京时间）" : "DAILY TREND (LAST 14 DAYS · UTC+8)"}
                </h2>
                {analytics.daily.length === 0 ? (
                  <div className="py-6 text-center font-arcade text-xs text-[#6f9784]">
                    {isZh ? "暂无每日记录" : "No daily records yet"}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left font-arcade text-[11px]">
                      <thead>
                        <tr className="border-b border-[#1f3d2f] text-[#8fb6a3]">
                          <th className="py-1.5">{isZh ? "日期" : "DATE"}</th>
                          <th className="py-1.5 text-right">UV</th>
                          <th className="py-1.5 text-right">PV</th>
                          <th className="py-1.5 text-right">{isZh ? "抽卡" : "CARDS"}</th>
                          <th className="py-1.5 text-right">{isZh ? "完测" : "QUIZ"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analytics.daily.map((row) => (
                          <tr key={row.date} className="border-b border-[#142a20]/80 text-[#e8e2d2]">
                            <td className="py-1.5">{row.date}</td>
                            <td className="py-1.5 text-right text-[#3ee07f] font-bold">{row.uv}</td>
                            <td className="py-1.5 text-right text-[#56cfe1]">{row.pv}</td>
                            <td className="py-1.5 text-right text-[#f2c14e] font-bold">{row.cards}</td>
                            <td className="py-1.5 text-right text-[#f4a28c]">{row.quizzes}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="px-panel rounded-xl p-5 space-y-3">
                <h2 className="font-arcade text-xs font-black tracking-wider text-[#f2c14e]">
                  {isZh ? "热门圣诞人格分布" : "TOP HOLIDAY MBTI TYPES"}
                </h2>
                {topMbti.length === 0 ? (
                  <div className="py-6 text-center font-arcade text-xs text-[#6f9784]">
                    {isZh ? "暂无完测记录，快去 /quiz 测测吧" : "No completed quizzes yet"}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {topMbti.map(([code, cnt]) => {
                      const prof = HOLIDAY_MBTI_PROFILES[code as HolidayMbtiCode];
                      const pct =
                        analytics.quizCompleted > 0
                          ? Math.round((cnt / analytics.quizCompleted) * 100)
                          : 0;
                      return (
                        <div
                          key={code}
                          className="flex items-center justify-between gap-2 rounded bg-[#0b1b14] border border-[#1d392c] px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-arcade text-[10px] font-black text-[#f2c14e]">
                              {code}
                            </span>
                            <span className="text-[#f7f1e1] truncate">
                              {prof ? (isZh ? prof.nameZh : prof.nameEn) : code}
                            </span>
                          </div>
                          <span className="font-arcade text-[11px] font-bold text-[#86efac] shrink-0">
                            {cnt} ({pct}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Gift Exchange Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <div className="px-panel rounded-xl p-4 sm:p-5 space-y-1">
                <div className="font-arcade text-[10px] text-[#8fb6a3]">
                  {isZh ? "已生成赠卡链接" : "GIFT LINKS CREATED"}
                </div>
                <div className="font-arcade text-2xl sm:text-3xl font-black text-[#f2c14e]">
                  {data.giftsCreated}
                </div>
              </div>
              <div className="px-panel rounded-xl p-4 sm:p-5 space-y-1">
                <div className="font-arcade text-[10px] text-[#8fb6a3]">
                  {isZh ? "已领取赠卡次数" : "GIFTS CLAIMED"}
                </div>
                <div className="font-arcade text-2xl sm:text-3xl font-black text-[#3ee07f]">
                  {data.giftsClaimed}
                </div>
                <div className="font-arcade text-[10px] text-[#86efac]">
                  {isZh ? `领取率 ${claimRate}%` : `${claimRate}% CLAIMED`}
                </div>
              </div>
              <div className="px-panel rounded-xl p-4 sm:p-5 space-y-1">
                <div className="font-arcade text-[10px] text-[#8fb6a3]">
                  {isZh ? "待拆封赠卡" : "WAITING TO UNWRAP"}
                </div>
                <div className="font-arcade text-2xl sm:text-3xl font-black text-[#56cfe1]">
                  {data.giftsPending}
                </div>
              </div>
            </div>

            <div className="text-center font-arcade text-[10px] text-[#6d9481]">
              {isZh
                ? `最后同步：${formatTimeShort(data.updatedAt)}`
                : `Last synced: ${formatTimeShort(data.updatedAt)}`}
            </div>
          </>
        )}
      </div>
    </SiteShell>
  );
}
