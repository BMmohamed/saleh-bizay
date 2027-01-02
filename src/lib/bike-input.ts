import { latinDigits } from "./filters.ts";
import type { Color } from "./bikes.ts";

/** الخانات الاختيارية: مطفأة افتراضيًا، ولكل واحدة زر تفعيل في كل دراجة */
export const extraFields = {
  accidents: "الحوادث أو الرش",
  registration: "الاستمارة",
  inspection: "الفحص",
  defects: "العيوب المعروفة",
  owners: "عدد الملاك",
  mods: "التعديلات والإضافات",
} as const;
export type ExtraKey = keyof typeof extraFields;
export type Extras = Partial<Record<ExtraKey, { on: boolean; text: string }>>;

export const bikeTypes = ["رياضية", "ستريت", "كروزر", "كلاسيك", "طرق وعرة", "سكوتر", "سياحية"];

export const availabilities = { available: "متاحة", reserved: "محجوزة", sold: "مباعة" } as const;
export type Availability = keyof typeof availabilities;
export const isAvailability = (v: unknown): v is Availability => typeof v === "string" && Object.hasOwn(availabilities, v);

export type BikeInput = {
  name: string;
  brand: string;
  model: string;
  type: string;
  condition: "new" | "used";
  year: number | null;
  showYear: boolean;
  availability: Availability;
  featured: boolean;
  published: boolean;
  engineCc: number | null;
  mileageKm: number | null;
  gears: string | null;
  cooling: string | null;
  brakes: string | null;
  warranty: string | null;
  meter: string | null;
  security: string | null;
  wheels: string | null;
  videoUrl: string | null;
  price: number | null;
  priceHidden: boolean;
  colors: Color[];
  about: string | null;
  images: string[];
  extras: Extras;
};
export type Errors = Record<string, string>;
export type Parsed<T> = { ok: true; data: T } | { ok: false; errors: Errors };

export const MAX_IMAGES = 20;
/** الصور المرفوعة من لوحة التحكم، أو الصور التجريبية داخل المشروع */
const imagePath = /^\/(media\/[0-9a-f-]{36}|bikes\/[a-z]+)\.webp$/;

export function httpsUrl(value: string): string | undefined {
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".") ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** حتى 12 لونًا بدون تكرار، وكل درجة بصيغة ‎#RRGGBB فقط */
export function parseColors(raw: unknown): Color[] {
  const colors: Color[] = [];
  for (const c of Array.isArray(raw) ? raw.slice(0, 12) : []) {
    const name = isRecord(c) && typeof c.name === "string" ? c.name.trim().slice(0, 30) : "";
    if (isRecord(c) && name && typeof c.hex === "string" && /^#[0-9a-f]{6}$/i.test(c.hex) && !colors.some((x) => x.name === name)) colors.push({ name, hex: c.hex });
  }
  return colors;
}

/** التحقق على الخادم من كل ما يصل من النموذج */
export function parseBike(raw: unknown): Parsed<BikeInput> {
  const input = isRecord(raw) ? raw : {};
  const errors: Errors = {};
  const text = (key: string, max = 80) => {
    const value = typeof input[key] === "string" ? input[key].replaceAll("\0", "").trim() : "";
    if (value.length > max) errors[key] = `النص أطول من ${max} حرف`;
    return value;
  };
  const optional = (key: string, max?: number) => text(key, max) || null;
  const int = (key: string, min: number, max: number) => {
    const value = latinDigits(String(input[key] ?? "")).replace(/[,٬\s]/g, "");
    if (!value) return null;
    const n = /^\d{1,9}$/.test(value) ? Number(value) : NaN;
    if (n >= min && n <= max) return n;
    errors[key] = `اكتب رقمًا بين ${min} و${max}`;
    return null;
  };

  const data: BikeInput = {
    name: text("name"),
    brand: text("brand", 40),
    model: text("model", 40),
    type: text("type", 40),
    condition: input.condition === "used" ? "used" : "new",
    year: int("year", 1900, 2100),
    showYear: input.showYear === true,
    availability: isAvailability(input.availability) ? input.availability : "available",
    featured: input.featured === true,
    published: input.published === true,
    engineCc: int("engineCc", 1, 9999),
    mileageKm: int("mileageKm", 0, 9999999),
    gears: optional("gears", 40),
    cooling: optional("cooling", 40),
    brakes: optional("brakes", 60),
    warranty: optional("warranty", 120),
    meter: optional("meter", 60),
    security: optional("security", 60),
    wheels: optional("wheels", 60),
    videoUrl: optional("videoUrl", 500),
    price: int("price", 1, 999999999),
    priceHidden: input.priceHidden === true,
    colors: [],
    about: optional("about", 2000),
    images: [],
    extras: {},
  };

  if (data.videoUrl) {
    const url = httpsUrl(data.videoUrl);
    if (url) data.videoUrl = url;
    else errors.videoUrl = "الرابط غير صحيح";
  }
  data.colors = parseColors(input.colors);
  const images = Array.isArray(input.images) ? input.images : [];
  data.images = [...new Set(images.filter((v): v is string => typeof v === "string" && imagePath.test(v)))];
  if (images.length > MAX_IMAGES) errors.images = `الحد الأقصى ${MAX_IMAGES} صورة`;

  const extras = isRecord(input.extras) ? input.extras : {};
  for (const key of Object.keys(extraFields) as ExtraKey[]) {
    const item = extras[key];
    if (!isRecord(item)) continue;
    const value = typeof item.text === "string" ? item.text.trim() : "";
    if (value.length > 500) errors[key] = "النص أطول من 500 حرف";
    if (item.on === true && !value) errors[key] = "اكتب المعلومة أو أطفئ الخانة";
    if (item.on === true || value) data.extras[key] = { on: item.on === true, text: value };
  }

  if (!data.name) errors.name ??= "اكتب اسم الدراجة";
  if (data.published) {
    if (!data.brand) errors.brand ??= "اكتب الماركة";
    if (!data.model) errors.model ??= "اكتب الموديل";
    if (!data.type) errors.type ??= "اختر النوع";
    if (data.engineCc === null) errors.engineCc ??= "اكتب سعة المحرك";
    if (data.mileageKm === null) errors.mileageKm ??= "اكتب الممشى، أو 0 للجديدة";
    if (!data.images.length) errors.images ??= "أضف صورة واحدة على الأقل";
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}

/** الأساسية والإضافية الفارغة فقط. السنة والاختيارية المطفأة لا تُعد نقصًا */
export function missingFields(b: BikeInput): string[] {
  return (
    [
      ["الماركة", b.brand], ["الموديل", b.model], ["النوع", b.type], ["سعة المحرك", b.engineCc], ["الممشى", b.mileageKm !== null],
      ["الصور", b.images.length], ["السعر", b.price], ["الغيارات", b.gears], ["الألوان", b.colors.length], ["التبريد", b.cooling],
      ["الفرامل", b.brakes], ["النبذة", b.about], ["الضمان", b.warranty], ["العداد", b.meter], ["نظام الأمان", b.security], ["العجلات", b.wheels], ["الفيديو", b.videoUrl],
    ] as const
  ).filter(([, value]) => !value).map(([label]) => label);
}
