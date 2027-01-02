import type { ExtraKey } from "./bike-input.ts";

export type Color = { name: string; hex: string };

export type Bike = {
  id: number;
  name: string;
  brand: string;
  model: string;
  type: string;
  condition: "new" | "used";
  /** اختيارية: تظهر بجنب جديد/مستعمل فقط إذا وُجدت */
  year: number | null;
  availability: "available" | "reserved" | "sold";
  featured: boolean;
  engineCc: number;
  /** الفارغ غير معروف ولا يظهر */
  mileageKm: number | null;
  gears: string | null;
  cooling: string | null;
  brakes: string | null;
  warranty: string | null;
  meter: string | null;
  security: string | null;
  wheels: string | null;
  videoUrl: string | null;
  /** بدون سعر يظهر «عند التواصل» */
  price: number | null;
  colors: Color[];
  about: string | null;
  images: string[];
  /** المفعّلة فقط */
  extras: Partial<Record<ExtraKey, string>>;
};

const number = new Intl.NumberFormat("en-US");

export const conditionName = (b: Bike) => (b.condition === "new" ? "جديد" : "مستعمل");
export const conditionLabel = (b: Bike) => (b.year ? `${conditionName(b)} ${b.year}` : conditionName(b));
export const priceLabel = (b: Bike) => (b.price ? `${number.format(b.price)} ل.س` : "عند التواصل");
export const engineLabel = (b: Bike) => `${b.engineCc} سي سي`;
export const mileageLabel = (b: Bike) => (b.mileageKm === null ? null : `${number.format(b.mileageKm)} كم`);

/** عدد الدراجات بصيغة عربية صحيحة */
export const countLabel = (n: number) => (n === 1 ? "دراجة واحدة" : n === 2 ? "دراجتان" : `${n} ${n <= 10 ? "دراجات" : "دراجة"}`);

/** الماركات الأكثر عددًا، ومع كل واحدة صورة أحدث دراجة فيها */
export function topBrands(bikes: Pick<Bike, "brand" | "images">[], max = 6) {
  const groups = new Map<string, { brand: string; image: string; count: number }>();
  for (const { brand, images } of bikes) {
    const g = groups.get(brand);
    if (g) g.count++;
    else groups.set(brand, { brand, image: images[0], count: 1 });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count).slice(0, max);
}

export function priceMessage(b: Pick<Bike, "id" | "name" | "price">, siteUrl = process.env.NEXT_PUBLIC_SITE_URL) {
  const ask = b.price ? "آخر سعر" : "سعر";
  const text = `السلام عليكم، أستفسر عن ${ask} ${b.name}، رقم ${b.id}`;
  return siteUrl ? `${text}\n${siteUrl.replace(/\/$/, "")}/bikes/${b.id}` : text;
}
