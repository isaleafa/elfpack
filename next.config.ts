import type { NextConfig } from "next";

const PAGE_EDGE_CACHE_HEADERS = [
  {
    key: "Cache-Control",
    value: "public, max-age=0, s-maxage=60, stale-while-revalidate=30",
  },
  {
    key: "Cloudflare-CDN-Cache-Control",
    value: "public, max-age=60",
  },
];

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      { source: "/", headers: PAGE_EDGE_CACHE_HEADERS },
      { source: "/dex", headers: PAGE_EDGE_CACHE_HEADERS },
      { source: "/quiz", headers: PAGE_EDGE_CACHE_HEADERS },
      {
        source: "/gift/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      {
        source: "/cards/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/fonts/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },
};

export default nextConfig;
