import type { MetadataRoute } from "next";

// لوحة التحكم فيها noindex خاص بها، فلا تُذكر هنا حتى يقرأه Google
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${process.env.NEXT_PUBLIC_SITE_URL}/sitemap.xml` };
}
