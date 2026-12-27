/** قراءة الفلاتر من رابط الصفحة. أي قيمة غير صالحة تُهمل. */
export const sorts = {
  newest: "الأحدث إضافة",
  "price-asc": "السعر: من الأقل",
  "price-desc": "السعر: من الأعلى",
  "mileage-asc": "الممشى: من الأقل",
} as const;
export type Sort = keyof typeof sorts;

export const engines = {
  "0-400": "حتى 400 سي سي",
  "401-750": "401 إلى 750 سي سي",
  "751-1000": "751 إلى 1000 سي سي",
  "1001-": "أكثر من 1000 سي سي",
} as const;

export type Filters = {
  q?: string;
  type?: string;
  brand?: string;
  priceMin?: number;
  priceMax?: number;
  engine?: keyof typeof engines;
  yearMin?: number;
  yearMax?: number;
  available?: boolean;
  sort: Sort;
};

export type RawParams = Record<string, string | string[] | undefined>;

const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
export const latinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)));

export function parseFilters(raw: RawParams): Filters {
  const text = (key: string) => {
    const v = raw[key];
    return (Array.isArray(v) ? v[0] : v)?.replaceAll("\0", "").trim().slice(0, 80) || undefined;
  };
  const int = (key: string) => {
    const digits = latinDigits(text(key) ?? "").replace(/[,٬\s]/g, "");
    return /^\d{1,8}$/.test(digits) ? Number(digits) : undefined;
  };
  const engine = text("engine");
  const sort = text("sort");
  return {
    q: text("q"),
    type: text("type"),
    brand: text("brand"),
    priceMin: int("priceMin"),
    priceMax: int("priceMax"),
    engine: engine && Object.hasOwn(engines, engine) ? (engine as Filters["engine"]) : undefined,
    yearMin: int("yearMin"),
    yearMax: int("yearMax"),
    available: text("available") === "1" || undefined,
    sort: sort && Object.hasOwn(sorts, sort) ? (sort as Sort) : "newest",
  };
}
