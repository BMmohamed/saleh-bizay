import type { MetadataRoute } from "next";
import { getBikes } from "@/lib/data";

/** صفحات الموقع لـ Google. تتبع قائمة الدراجات، فتخرج منها المحذوفة والمخفية */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const bikes = await getBikes("all");
  const paths = ["", "/bikes", "/bikes/new", "/bikes/used", "/sell", "/faq", ...bikes.map(({ id }) => `/bikes/${id}`)];
  return paths.map((path) => ({ url: `${process.env.NEXT_PUBLIC_SITE_URL}${path}` }));
}
