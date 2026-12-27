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
  mileageKm: number;
  gears: string | null;
  cooling: string | null;
  brakes: string | null;
  warranty: string | null;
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
export const priceLabel = (b: Bike) => (b.price ? `${number.format(b.price)} ر.س` : "عند التواصل");
export const engineLabel = (b: Bike) => `${b.engineCc} سي سي`;
export const mileageLabel = (b: Bike) => `${number.format(b.mileageKm)} كم`;

export function priceMessage(b: Pick<Bike, "id" | "name" | "price">, siteUrl = process.env.NEXT_PUBLIC_SITE_URL) {
  const ask = b.price ? "آخر سعر" : "سعر";
  const text = `السلام عليكم، أستفسر عن ${ask} ${b.name}، رقم ${b.id}`;
  return siteUrl ? `${text}\n${siteUrl.replace(/\/$/, "")}/bikes/${b.id}` : text;
}
