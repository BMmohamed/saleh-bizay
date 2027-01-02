import { type Errors, isRecord, type Parsed } from "./bike-input.ts";
import { latinDigits } from "./filters.ts";

/** الخانات الوحيدة التي يغيّرها رابط التعبئة. السعر والاسم والموديل والصور والنشر من لوحة التحكم فقط */
export const specLabels = {
  gears: "الغيارات", cooling: "التبريد", brakes: "الفرامل", wheels: "نوع العجلات", meter: "نوع العداد", security: "نظام الأمان", warranty: "الضمان",
} as const;
export type SpecKey = keyof typeof specLabels;
export type Specs = Record<SpecKey, string | null> & { brand: string; type: string; engineCc: number; about: string | null };
export type SpecsBike = Specs & { id: number; name: string; model: string; image: string | null };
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
  const cc = latinDigits(String(input.engineCc ?? "")).trim();
  const engineCc = /^\d{1,4}$/.test(cc) ? Number(cc) : 0;
  if (!engineCc) errors.engineCc = "اكتب رقمًا بين 1 و9999";
  // الدراجة المنشورة لا تُقبل بدون ماركة وقسم
  const required = (key: string, message: string) => {
    const value = text(key, 40) ?? "";
    if (!value) errors[key] = message;
    return value;
  };
  const data: Specs = {
    brand: required("brand", "اكتب الماركة"),
    type: required("type", "اختر القسم"),
    engineCc,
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
