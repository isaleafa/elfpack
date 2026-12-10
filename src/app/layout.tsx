import type { Metadata } from "next";
import "./globals.css";
import { Silkscreen } from "next/font/google";
import { LangProvider } from "@/components/LangContext";

const pixelFont = Silkscreen({
  weight: ["400", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-pixel",
});

export const metadata: Metadata = {
  title: "ElfPack · 2026 Holiday MBTI & 3D Retro Pixel Card Packs",
  description:
    "Discover your 16-type 2026 Holiday MBTI personality and hand-tear 3D foil packs to collect & gift 100 bespoke retro pixel holiday cards.",
  openGraph: {
    title: "ElfPack 2026 · Holiday MBTI & 100-Card Pixel Pack",
    description:
      "Take the 30-second 16-type Christmas MBTI test and rip 3D foil packs to unlock 100 retro pixel holiday cards!",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={pixelFont.variable} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <LangProvider>{children}</LangProvider>
      </body>
    </html>
  );
}
