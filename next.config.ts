import type { NextConfig } from "next";

// رابط الموقع في رسائل واتساب: الدومين إذا كُتب، وإلا رابط النسخة المنشورة على Vercel
const vercelHost = process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : "");

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_SITE_URL: siteUrl },
  // لا يُفتح الموقع داخل إطار موقع آخر، ولا يُخمَّن نوع الملفات
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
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
