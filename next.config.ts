import type { NextConfig } from "next";

// رابط الموقع في رسائل واتساب: الدومين إذا كُتب، وإلا رابط النسخة المنشورة على Vercel
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_SITE_URL: siteUrl },
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // القاعدة المحلية لا تتحمل عدة عمليات بناء متزامنة
  experimental: process.env.LOCAL_DB === "1" ? { cpus: 1 } : {},
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
