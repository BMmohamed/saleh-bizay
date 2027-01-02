import type { ISql } from "postgres";
import type { Availability, BikeInput } from "./bike-input.ts";
import { client } from "./db.ts";
import { SOLD_DELETE_DAYS, type Settings } from "./settings.ts";

export type AdminBike = BikeInput & { id: number; soldAt: Date | null };

const columns = () => client()`
  id, name, brand, model, type, condition, year, show_year as "showYear", availability, featured, published,
  engine_cc as "engineCc", mileage_km as "mileageKm", gears, cooling, brakes, warranty, meter, security, wheels, video_url as "videoUrl",
  price, price_hidden as "priceHidden", colors, about, images, extras, sold_at as "soldAt"`;

const toRow = (b: BikeInput) => ({
  name: b.name, brand: b.brand, model: b.model, type: b.type, condition: b.condition, year: b.year, show_year: b.showYear,
  availability: b.availability, featured: b.featured, published: b.published, engine_cc: b.engineCc, mileage_km: b.mileageKm,
  gears: b.gears, cooling: b.cooling, brakes: b.brakes, warranty: b.warranty, meter: b.meter, security: b.security, wheels: b.wheels, video_url: b.videoUrl, price: b.price,
  price_hidden: b.priceHidden, colors: client().json(b.colors), about: b.about, images: b.images, extras: client().json(b.extras),
});

export async function listAdminBikes(): Promise<AdminBike[]> {
  return client()<AdminBike[]>`select ${columns()} from bikes order by (availability = 'sold'), created_at desc, id desc`;
}

export async function getAdminBike(id: number): Promise<AdminBike | undefined> {
  const [bike] = await client()<AdminBike[]>`select ${columns()} from bikes where id = ${id}`;
  return bike;
}

export async function insertBike(b: BikeInput, sql: ISql = client()): Promise<number> {
  const [row] = await sql`
    insert into bikes ${sql({ ...toRow(b), sold_at: b.availability === "sold" ? new Date() : null })} returning id`;
  return row.id;
}

/** يرجع الصور التي أُزيلت من الدراجة، أو undefined إذا الدراجة غير موجودة */
export async function updateBike(id: number, b: BikeInput): Promise<string[] | undefined> {
  return client().begin(async (sql) => {
    const [old] = await sql`select images from bikes where id = ${id} for update`;
    if (!old) return undefined;
    await sql`
      update bikes set ${sql(toRow(b))}, sold_at = ${b.availability === "sold" ? sql`coalesce(sold_at, now())` : sql`null`}
      where id = ${id}`;
    return (old.images as string[]).filter((src) => !b.images.includes(src));
  });
}

export async function setAvailability(id: number, value: Availability) {
  const sql = client();
  await sql`
    update bikes set availability = ${value}, sold_at = ${value === "sold" ? sql`coalesce(sold_at, now())` : sql`null`}
    where id = ${id}`;
}

export async function setFeatured(id: number, value: boolean) {
  await client()`update bikes set featured = ${value} where id = ${id}`;
}

export async function hideBike(id: number) {
  await client()`update bikes set published = false where id = ${id}`;
}

export async function deleteBike(id: number): Promise<string[]> {
  const [row] = await client()`delete from bikes where id = ${id} returning images`;
  return row?.images ?? [];
}

/** يحذف المباعة التي مضى عليها 7 أيام، إذا كان الحذف مفعّلًا. يرجع صورها التي لا تستخدمها دراجة أخرى */
export async function deleteOldSoldBikes(): Promise<{ count: number; images: string[] }> {
  const rows = await client()`
    delete from bikes
    where availability = 'sold' and sold_at <= now() - ${SOLD_DELETE_DAYS}::int * interval '1 day'
      and (select delete_sold from shop_settings)
    returning images`;
  return { count: rows.length, images: await unusedImages(rows.flatMap((r) => r.images as string[])) };
}

/** الصورة نفسها قد تكون في دراجة أخرى، فلا يُحذف ملفها */
export async function unusedImages(images: string[]): Promise<string[]> {
  if (!images.length) return [];
  const rows = await client()<{ src: string }[]>`select distinct unnest(images) as src from bikes`;
  const used = new Set(rows.map((r) => r.src));
  return images.filter((src) => !used.has(src));
}

export async function saveSettings(s: Settings) {
  const sql = client();
  const { mapUrl, faqs, deleteSold, ...rest } = s;
  await sql`update shop_settings set ${sql({ ...rest, map_url: mapUrl, delete_sold: deleteSold, faqs: sql.json(faqs) })}, updated_at = now()`;
}

export async function exportAll() {
  const sql = client();
  const bikes = await sql`select * from bikes order by id`;
  const [settings] = await sql`select * from shop_settings`;
  delete settings.fill_token;
  const sellRequests = await sql`select * from sell_requests order by id`;
  return { exportedAt: new Date().toISOString(), bikes: bikes.map((b) => ({ ...b, search_text: undefined })), settings, sellRequests };
}
