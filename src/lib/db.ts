import postgres from "postgres";
import type { Filters } from "./filters.ts";
import type { Bike } from "./bikes.ts";
import { SOLD_DELETE_DAYS, SOLD_HIDE_DAYS, type Settings } from "./settings.ts";

export type BikeScope = "all" | "new" | "used" | "featured";

const globalDb = globalThis as { sql?: postgres.Sql };

/**
 * نفس الكود للقاعدة المحلية وSupabase، والفرق في الاتصال فقط:
 * Supabase (Transaction pooler) لا يقبل الأوامر المسمّاة، ولا إرسال أمر قبل وصول رد الذي قبله. والمحلية جلسة واحدة يتشاركها الجميع،
 * فتحتاج أوامر مسمّاة واتصالًا واحدًا حتى لا تختلط الاستعلامات المتزامنة.
 */
export function client() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL غير موجود. شغّل المشروع عبر npm run dev أو npm start.");
  const local = process.env.LOCAL_DB === "1";
  return (globalDb.sql ??= postgres(url, {
    prepare: local,
    max: local ? 1 : 3,
    ...(local ? {} : { max_pipeline: 1, ssl: "require" as const }),
    idle_timeout: 20,
    onnotice: () => {},
  }));
}

export const closeDb = () => globalDb.sql?.end();

const columns = (sql: postgres.Sql) => sql`
  id, name, brand, model, type, condition, year, availability, featured,
  engine_cc as "engineCc", mileage_km as "mileageKm", gears, cooling, brakes, warranty, meter, security, wheels,
  video_url as "videoUrl", price, colors, about, images, extras`;

/** public_bikes فيها المنشورة فقط وبدون أي معلومة مخفية. المباعة تختفي من القوائم بعد 7 أيام (ثم تُحذف)، أو 14 يومًا إذا كان الحذف موقوفًا */
const visible = (sql: postgres.Sql, scope: BikeScope) => sql`
  (sold_at is null or sold_at > now() - (select case when delete_sold then ${SOLD_DELETE_DAYS}::int else ${SOLD_HIDE_DAYS}::int end from shop_settings) * interval '1 day')
  ${scope === "featured" ? sql`and featured` : scope === "all" ? sql`` : sql`and condition = ${scope}`}`;

export async function queryBikes(scope: BikeScope, f: Filters = { sort: "newest" }): Promise<Bike[]> {
  const sql = client();
  const words = (f.q ?? "").split(/\s+/).filter(Boolean).slice(0, 8);
  const [ccMin, ccMax] = f.engine?.split("-") ?? [];
  const order = {
    newest: sql`created_at desc`,
    "price-asc": sql`price asc nulls last`,
    "price-desc": sql`price desc nulls last`,
    "mileage-asc": sql`mileage_km asc nulls last`,
  }[f.sort];

  return sql<Bike[]>`
    select ${columns(sql)} from public_bikes
    where ${visible(sql, scope)}
    ${words.reduce((all, w) => sql`${all} and position(normalize_ar(${w}) in search_text) > 0`, sql``)}
    ${f.type ? sql`and type = ${f.type}` : sql``}
    ${f.brand ? sql`and brand = ${f.brand}` : sql``}
    ${f.priceMin !== undefined ? sql`and price >= ${f.priceMin}` : sql``}
    ${f.priceMax !== undefined ? sql`and price <= ${f.priceMax}` : sql``}
    ${ccMin ? sql`and engine_cc >= ${Number(ccMin)}` : sql``}
    ${ccMax ? sql`and engine_cc <= ${Number(ccMax)}` : sql``}
    ${f.yearMin !== undefined ? sql`and year >= ${f.yearMin}` : sql``}
    ${f.yearMax !== undefined ? sql`and year <= ${f.yearMax}` : sql``}
    ${f.available ? sql`and availability = 'available'` : sql``}
    order by (availability = 'sold'), ${order}, id desc`;
}

/** المباعة القديمة تفتح برابطها المباشر حتى لا ينكسر رابط أُرسل سابقًا */
export async function queryBike(id: number): Promise<Bike | undefined> {
  const sql = client();
  const [bike] = await sql<Bike[]>`select ${columns(sql)} from public_bikes where id = ${id}`;
  return bike;
}

export async function querySimilar(bike: Pick<Bike, "id" | "type" | "condition">, count: number): Promise<Bike[]> {
  const sql = client();
  return sql<Bike[]>`
    select ${columns(sql)} from public_bikes
    where availability <> 'sold' and id <> ${bike.id}
    order by (type = ${bike.type}) desc, (condition = ${bike.condition}) desc, created_at desc
    limit ${count}`;
}

export type Facets = { types: string[]; brands: string[]; years: number[]; hasPrices: boolean };

export async function queryFacets(scope: BikeScope): Promise<Facets> {
  const sql = client();
  const [row] = await sql<Facets[]>`
    select
      coalesce(array_agg(distinct type), '{}') as types,
      coalesce(array_agg(distinct brand), '{}') as brands,
      coalesce(array_agg(distinct year order by year desc) filter (where year is not null), '{}') as years,
      count(price) > 0 as "hasPrices"
    from public_bikes where ${visible(sql, scope)}`;
  return { ...row };
}

export async function querySettings(): Promise<Settings> {
  const [row] = await client()<Settings[]>`
    select whatsapp, phone, address, hours, map_url as "mapUrl", instagram, snapchat, tiktok, x, faqs, delete_sold as "deleteSold" from shop_settings`;
  return { ...row };
}
