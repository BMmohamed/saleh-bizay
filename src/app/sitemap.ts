import type { MetadataRoute } from "next";
import { getBikes, getSettings } from "@/lib/data";

/** صفحات الموقع لـ Google. تتبع قائمة الدراجات، فتخرج منها المحذوفة والمخفية، ولا تُذكر الصفحات الفارغة */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [bikes, settings] = await Promise.all([getBikes("all"), getSettings()]);
  const used = bikes.some((b) => b.condition === "used");
  const faq = settings.faqs.some((f) => f.a);
  const paths = ["", "/bikes", "/bikes/new", ...(used ? ["/bikes/used"] : []), "/sell", ...(faq ? ["/faq"] : []), "/privacy", ...bikes.map(({ id }) => `/bikes/${id}`)];
  return paths.map((path) => ({ url: `${process.env.NEXT_PUBLIC_SITE_URL}${path}` }));
}
