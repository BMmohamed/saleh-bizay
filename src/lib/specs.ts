import { type Errors, isRecord, type Parsed } from "./bike-input.ts";
import { latinDigits } from "./filters.ts";

/** الخانات الوحيدة التي يغيّرها رابط التعبئة. السعر والاسم والصور والنشر من لوحة التحكم فقط */
export type Specs = { engineCc: number; gears: string | null; cooling: string | null; brakes: string | null; warranty: string | null; about: string | null };
export type SpecsBike = Specs & { id: number; name: string; brand: string; model: string; image: string | null };

export const specLabels = { gears: "الغيارات", cooling: "التبريد", brakes: "الفرامل", warranty: "الضمان" } as const;
export type SpecKey = keyof typeof specLabels;
export const specKeys = Object.keys(specLabels) as SpecKey[];
export const specOptions: Record<SpecKey, string[]> = {
  gears: ["4 غيارات", "5 غيارات", "6 غيارات", "أوتوماتيك"],
  cooling: ["تبريد هوائي", "تبريد زيتي", "تبريد سائل"],
  brakes: ["ديسك أمامي وخلفي", "ديسك أمامي وفرام خلفي", "فرام عادي"],
  warranty: ["بدون ضمان", "6 أشهر", "سنة", "سنتان"],
};
const max: Record<SpecKey, number> = { gears: 40, cooling: 40, brakes: 60, warranty: 120 };

/** النبذة اختيارية فلا تُعد ناقصة */
export const missingSpecs = (b: Pick<Specs, SpecKey>) => specKeys.filter((k) => !b[k]);

export function parseSpecs(raw: unknown): Parsed<Specs> {
  const input = isRecord(raw) ? raw : {};
  const errors: Errors = {};
  const text = (key: string, limit: number) => {
    const value = typeof input[key] === "string" ? input[key].replaceAll("\0", "").trim() : "";
    if (value.length > limit) errors[key] = `النص أطول من ${limit} حرف`;
    return value || null;
  };
  const cc = latinDigits(String(input.engineCc ?? "")).trim();
  const engineCc = /^\d{1,4}$/.test(cc) ? Number(cc) : 0;
  if (!engineCc) errors.engineCc = "اكتب رقمًا بين 1 و9999";
  const data: Specs = {
    engineCc,
    gears: text("gears", max.gears),
    cooling: text("cooling", max.cooling),
    brakes: text("brakes", max.brakes),
    warranty: text("warranty", max.warranty),
    about: text("about", 2000),
  };
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}
