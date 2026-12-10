"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "./LangContext";
import { getCopy } from "@/lib/i18n";
import { DEX_UPDATED_EVENT, readDexStore } from "@/lib/collection";
import { preloadCardAtlas } from "@/lib/cardArt";
import { trackPageView } from "@/lib/analyticsClient";

export function SiteShell({
  children,
  hideNav = false,
  wide = false,
}: {
  children: React.ReactNode;
  hideNav?: boolean;
  wide?: boolean;
}) {
  const { lang, setLang } = useLang();
  const pathname = usePathname();
  const t = getCopy(lang);
  const [{ count: dexCount, pulse: dexPulse }, setDexProgress] = useState({ count: 0, pulse: 0 });
  const cursorLightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const light = cursorLightRef.current;
    if (!light) return;

    const media = window.matchMedia(
      "(min-width: 48rem) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    let frame: number | undefined;
    let x = 0;
    let y = 0;

    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      x = event.clientX;
      y = event.clientY;
      if (frame !== undefined) return;
      frame = window.requestAnimationFrame(() => {
        frame = undefined;
        light.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        light.setAttribute("data-visible", "");
      });
    };

    const hide = () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      frame = undefined;
      light.removeAttribute("data-visible");
    };

    const disconnect = () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
      hide();
    };

    const sync = () => {
      if (media.matches) {
        window.addEventListener("pointermove", move, { passive: true });
        document.documentElement.addEventListener("pointerleave", hide);
        window.addEventListener("blur", hide);
      } else {
        disconnect();
      }
    };

    sync();
    media.addEventListener("change", sync);
    return () => {
      media.removeEventListener("change", sync);
      disconnect();
    };
  }, []);

  useEffect(() => {
    void preloadCardAtlas();
    const sync = (event?: Event) => {
      const count = Object.keys(readDexStore()).length;
      const newCard = event instanceof CustomEvent && event.detail?.isNew === true;
      setDexProgress((previous) => count === previous.count ? previous : {
        count,
        pulse: newCard && count > previous.count ? previous.pulse + 1 : previous.pulse,
      });
    };
    sync();
    window.addEventListener(DEX_UPDATED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(DEX_UPDATED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    trackPageView(pathname);
  }, [pathname]);

  const navItems = [
    { href: "/", label: t.navRip },
    { href: "/quiz", label: t.navQuiz },
    {
      href: "/dex",
      label: t.navDex,
      highlight: true,
    },
  ];
  const dexCounter = (
    <span key={dexPulse} className={`inline-block ${dexPulse > 0 ? "dex-count-bump" : ""}`}>
      {dexCount}/100
    </span>
  );

  return (
    <div className={`relative isolate min-h-screen flex flex-col ${hideNav ? "" : "pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0"}`}>
      <div aria-hidden className="px-ambience pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div ref={cursorLightRef} className="px-cursor-light" />
        <div className="px-snow" />
      </div>
      <header className="sticky top-0 z-40 border-b-2 border-[#1e3a2d] bg-[#0b1712]/90 backdrop-blur-md shadow-[0_6px_20px_rgba(0,0,0,0.35)]">
        <div className="px-candy-rule" />
        <div className="mx-auto max-w-5xl px-3 min-[22rem]:px-4 py-2.5 flex items-center justify-between gap-2 sm:gap-3">
          <Link href="/" className="group flex min-w-0 items-center gap-2 sm:gap-2.5">
            <img
              src="/brand-icon.png"
              alt="ElfPack"
              width={32}
              height={32}
              className="w-8 h-8 shrink-0 rounded-md shadow-[0_2px_8px_rgba(0,0,0,0.45)] group-hover:scale-105 transition-transform"
              style={{ imageRendering: "pixelated" }}
            />
            <div className="min-w-0">
              <div className="font-pixel font-bold text-[14px] min-[22rem]:text-base sm:text-lg leading-none whitespace-nowrap sm:tracking-[0.1em] text-[#f7f1e1] px-title-glow group-hover:text-[#f2c14e] transition-colors">
                ELFPACK <span className="text-[#f2c14e]">2026</span>
              </div>
              <div className="hidden min-[22rem]:block truncate font-arcade text-[11px] sm:text-xs tracking-[0.08em] text-[#8fc4aa]">
                {t.brandSub}
              </div>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {!hideNav && (
              <nav className="hidden md:flex items-center gap-1.5">
                {navItems.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`font-ui-pixel text-base px-3 py-1.5 border transition-colors ${
                        active
                          ? "border-[#f2c14e] bg-[#1a3a2c] text-[#f2c14e]"
                          : item.highlight
                            ? "border-[#2f664c] bg-[#10291e] text-[#86efac] hover:border-[#f2c14e] hover:text-[#f2c14e]"
                            : "border-transparent text-[#b8d4c5] hover:border-[#2a5240] hover:text-[#f7f1e1]"
                      }`}
                    >
                      {item.label}{item.href === "/dex" && <> {dexCounter}</>}
                    </Link>
                  );
                })}
              </nav>
            )}

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-btn text-xs px-2.5 py-1 ${
                  lang === "en" ? "px-btn-red" : "px-btn-dark"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("zh")}
                className={`px-btn text-xs px-2.5 py-1 ${
                  lang === "zh" ? "px-btn-red" : "px-btn-dark"
                }`}
              >
                中文
              </button>
            </div>
          </div>
        </div>
      </header>

      <main
        className={`relative flex-1 mx-auto w-full px-4 py-3 sm:py-4 ${
          wide ? "max-w-[1320px]" : "max-w-5xl"
        }`}
      >
        {children}
      </main>

      <footer className="relative z-10 mt-6 border-t border-[#1e3a2d] bg-[#07100c]/70 py-5 text-center font-arcade text-xs text-[#7ca390]">
        <div className="mx-auto max-w-5xl px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>ELFPACK · 100 PIXEL CARDS · 16 HOLIDAY MBTI</span>
          <div className="flex items-center gap-4">
            <Link href="/quiz" className="hover:text-[#f2c14e] transition-colors">
              /quiz
            </Link>
            <Link href="/dex" className="hover:text-[#f2c14e] transition-colors">
              /dex
            </Link>
            <Link href="/live" className="hover:text-[#f2c14e] transition-colors">
              /live
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Arcade Nav Bar (3 core pillars) */}
      {!hideNav && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t-2 border-[#1e3a2d] bg-[#0b1712]/95 backdrop-blur-md grid grid-cols-3">
          {[
            { href: "/", icon: "✦", label: t.navRip },
            { href: "/quiz", icon: "🎄", label: t.navQuiz },
            { href: "/dex", icon: "📖", label: t.navDex },
          ].map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.href === "/dex" ? `${item.label} ${dexCount}/100` : undefined}
                className={`relative py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex flex-col items-center justify-center font-ui-pixel text-sm transition-colors ${
                  active
                    ? "text-[#f2c14e] bg-[#163124] before:absolute before:top-0 before:left-1/4 before:right-1/4 before:h-[2px] before:bg-[#f2c14e]"
                    : "text-[#9ec0af]"
                }`}
              >
                <span className="text-sm leading-none mb-0.5">{item.icon}</span>
                {item.href === "/dex" ? dexCounter : <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
