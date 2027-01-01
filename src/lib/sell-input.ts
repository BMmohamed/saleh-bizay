import type { Errors, Parsed } from "./bike-input.ts";
import { latinDigits } from "./filters.ts";
import { normalizeWhatsapp } from "./settings.ts";

export const MAX_REQUEST_IMAGES = 8;
/** حد الطلب كاملًا مع صوره. Vercel لا يقبل أكثر من 4.5 ميجا */
export const MAX_REQUEST_BYTES = 4 * 1024 * 1024;
export const bikeStates = ["ممتازة", "جيدة جدًا", "جيدة", "تحتاج صيانة"] as const;
export const requestStatuses = { new: "جديد", contacted: "تم التواصل", rejected: "مرفوض", bought: "تم الشراء" } as const;
export type RequestStatus = keyof typeof requestStatuses;
export const isRequestStatus = (v: unknown): v is RequestStatus => typeof v === "string" && Object.hasOwn(requestStatuses, v);

export type SellInput = {
  name: string;
  phone: string;
  brand: string;
  model: string;
  year: number | null;
  mileageKm: number;
  engineCc: number;
  state: string;
  askingPrice: number;
  notes: string | null;
};

export function parseSell(raw: Record<string, unknown>): Parsed<SellInput> {
  const errors: Errors = {};
  const text = (key: string, max: number, missing?: string) => {
    const value = typeof raw[key] === "string" ? raw[key].replaceAll("\0", "").trim() : "";
    if (!value && missing) errors[key] = missing;
    if (value.length > max) errors[key] = `النص أطول من ${max} حرف`;
    return value;
  };
  const int = (key: string, min: number, max: number, missing?: string) => {
    const value = latinDigits(text(key, 20)).replace(/[,٬\s]/g, "");
    if (!value) {
      if (missing) errors[key] = missing;
      return null;
    }
    const n = /^\d{1,9}$/.test(value) ? Number(value) : NaN;
    if (n >= min && n <= max) return n;
    errors[key] = `اكتب رقمًا بين ${min} و${max}`;
    return null;
  };
  const typedPhone = text("phone", 30, "اكتب رقم جوالك");
  const phone = normalizeWhatsapp(typedPhone);
  if (typedPhone && !phone) errors.phone = "الرقم غير صحيح. مثال: 0991234567، أو اكتبه مع رمز الدولة";
  const state = text("state", 40);
  if (!(bikeStates as readonly string[]).includes(state)) errors.state = "اختر حالة الدراجة";
  const data = {
    name: text("name", 60, "اكتب اسمك"),
    phone,
    brand: text("brand", 40, "اكتب الماركة"),
    model: text("model", 40, "اكتب الموديل"),
    year: int("year", 1900, 2100),
    mileageKm: int("mileageKm", 0, 9999999, "اكتب الممشى"),
    engineCc: int("engineCc", 1, 9999, "اكتب سعة المحرك"),
    state,
    askingPrice: int("askingPrice", 1, 999999999, "اكتب السعر المطلوب"),
    notes: text("notes", 1000) || null,
  };
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data: data as SellInput };
}
