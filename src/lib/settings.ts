import { type Errors, httpsUrl, type Parsed } from "./bike-input.ts";
import { latinDigits } from "./filters.ts";

export type Faq = { q: string; a: string };
export type Settings = {
  whatsapp: string;
  phone: string;
  address: string;
  hours: string;
  mapUrl: string;
  instagram: string;
  snapchat: string;
  tiktok: string;
  x: string;
  faqs: Faq[];
  /** حذف الدراجة المباعة وصورها نهائيًا بعد SOLD_DELETE_DAYS */
  deleteSold: boolean;
};

/** مدة بقاء الدراجة المباعة: قبل حذفها، أو قبل إخفائها من القوائم إذا كان الحذف موقوفًا */
export const SOLD_DELETE_DAYS = 7;
export const SOLD_HIDE_DAYS = 14;

export const socials = { instagram: "إنستقرام", snapchat: "سناب شات", tiktok: "تيك توك", x: "إكس" } as const;

/** 09XXXXXXXX السوري يصير 9639XXXXXXXX، و05XXXXXXXXX التركي يصير 905XXXXXXXXX، وغيرهما يُكتب مع رمز الدولة */
export function normalizeWhatsapp(value: string): string | undefined {
  let digits = latinDigits(value).replace(/[^\d]/g, "").replace(/^00/, "");
  if (/^0?9\d{8}$/.test(digits)) digits = `963${digits.replace(/^0/, "")}`;
  else if (/^0?5\d{9}$/.test(digits)) digits = `90${digits.replace(/^0/, "")}`;
  digits = digits.replace(/^(963|90)0/, "$1");
  if (digits.startsWith("963")) return /^9639\d{8}$/.test(digits) ? digits : undefined;
  if (digits.startsWith("90")) return /^905\d{9}$/.test(digits) ? digits : undefined;
  return /^[1-9]\d{9,14}$/.test(digits) ? digits : undefined;
}

export function parseSettings(raw: unknown): Parsed<Settings> {
  const input = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const errors: Errors = {};
  const text = (key: string, max: number) => {
    const value = typeof input[key] === "string" ? input[key].replaceAll("\0", "").trim() : "";
    if (value.length > max) errors[key] = `النص أطول من ${max} حرف`;
    return value;
  };
  const link = (key: string) => {
    const value = text(key, 500);
    const url = value && httpsUrl(value);
    if (value && !url) errors[key] = "الصق الرابط كاملًا";
    return url || "";
  };
  const typed = text("whatsapp", 30);
  const whatsapp = typed && normalizeWhatsapp(typed);
  if (typed && !whatsapp) errors.whatsapp = "الرقم غير صحيح. مثال: 0991234567";

  const faqs: Faq[] = [];
  for (const [i, item] of (Array.isArray(input.faqs) ? input.faqs.slice(0, 30) : []).entries()) {
    const q = typeof item?.q === "string" ? item.q.trim() : "";
    const a = typeof item?.a === "string" ? item.a.trim() : "";
    if (!q && !a) continue;
    if (!q) errors[`faq${i}`] = "اكتب السؤال";
    if (q.length > 200 || a.length > 2000) errors[`faq${i}`] = "النص طويل جدًا";
    faqs.push({ q, a });
  }
  const data: Settings = {
    whatsapp: whatsapp || "",
    phone: latinDigits(text("phone", 30)),
    address: text("address", 200),
    hours: text("hours", 200),
    mapUrl: link("mapUrl"),
    instagram: link("instagram"),
    snapchat: link("snapchat"),
    tiktok: link("tiktok"),
    x: link("x"),
    faqs,
    // القيمة الناقصة تعني إيقاف الحذف، لأن الحذف لا رجعة فيه
    deleteSold: input.deleteSold === true,
  };
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}
