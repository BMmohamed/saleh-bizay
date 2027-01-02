import { type Errors, httpsUrl, isRecord, parseColors, type Parsed } from "./bike-input.ts";
import type { Color } from "./bikes.ts";
import { latinDigits } from "./filters.ts";

/** الخانات الوحيدة التي يغيّرها رابط التعبئة. السعر والصور والتوفر والنشر من لوحة التحكم فقط */
export const specLabels = {
  gears: "الغيارات", cooling: "التبريد", brakes: "الفرامل", wheels: "نوع العجلات", meter: "نوع العداد", security: "نظام الأمان", warranty: "الضمان",
} as const;
export type SpecKey = keyof typeof specLabels;
export type Specs = Record<SpecKey, string | null> & {
  name: string; brand: string; model: string; type: string; condition: "new" | "used"; year: number | null;
  engineCc: number; mileageKm: number; colors: Color[]; videoUrl: string | null; about: string | null;
};
export type SpecsBike = Specs & { id: number; image: string | null };
export const specKeys = Object.keys(specLabels) as SpecKey[];
export const specOptions: Record<SpecKey, string[]> = {
  gears: ["4 غيارات", "5 غيارات", "6 غيارات", "5 فاضي", "أوتوماتيك"],
  cooling: ["تبريد هوائي", "تبريد زيتي", "تبريد سائل"],
  brakes: ["دبل ديسك امامي", "ديسك أمامي وخلفي", "ديسك أمامي وفرام خلفي", "فرام عادي"],
  wheels: ["جنط", "سياخ", "دبل سياخ"],
  meter: ["عادي", "ديجيتال", "عادي وديجيتال"],
  security: ["بدون", "إنذار", "إنذار مع ريموت"],
  warranty: ["بدون ضمان", "6 أشهر", "سنة", "سنتان"],
};
const max: Record<SpecKey, number> = { gears: 40, cooling: 40, brakes: 60, wheels: 60, meter: 60, security: 60, warranty: 120 };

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
  const int = (key: string, min: number, limit: number) => {
    const value = latinDigits(String(input[key] ?? "")).replace(/[,٬\s]/g, "");
    if (!value) return null;
    const n = /^\d{1,9}$/.test(value) ? Number(value) : NaN;
    if (n >= min && n <= limit) return n;
    errors[key] = `اكتب رقمًا بين ${min} و${limit}`;
    return null;
  };
  const engineCc = int("engineCc", 1, 9999);
  if (engineCc === null) errors.engineCc ??= "اكتب سعة المحرك";
  const mileageKm = int("mileageKm", 0, 9999999);
  if (mileageKm === null) errors.mileageKm ??= "اكتب الممشى، أو 0 للجديدة";
  const video = text("videoUrl", 500);
  const videoUrl = video && (httpsUrl(video) ?? null);
  if (video && !videoUrl) errors.videoUrl ??= "الرابط غير صحيح";
  // الدراجة المنشورة لا تُقبل بدون هذه الخانات
  const required = (key: string, message: string, limit = 40) => {
    const value = text(key, limit) ?? "";
    if (!value) errors[key] = message;
    return value;
  };
  const data: Specs = {
    name: required("name", "اكتب اسم الدراجة", 80),
    brand: required("brand", "اكتب الماركة"),
    model: required("model", "اكتب الموديل"),
    type: required("type", "اختر القسم"),
    condition: input.condition === "used" ? "used" : "new",
    year: int("year", 1900, 2100),
    engineCc: engineCc ?? 0,
    mileageKm: mileageKm ?? 0,
    colors: parseColors(input.colors),
    videoUrl,
    gears: text("gears", max.gears),
    cooling: text("cooling", max.cooling),
    brakes: text("brakes", max.brakes),
    wheels: text("wheels", max.wheels),
    meter: text("meter", max.meter),
    security: text("security", max.security),
    warranty: text("warranty", max.warranty),
    about: text("about", 2000),
  };
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}
