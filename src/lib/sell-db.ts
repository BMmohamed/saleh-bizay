import { insertBike } from "./admin-db.ts";
import { client } from "./db.ts";
import type { RequestStatus, SellInput } from "./sell-input.ts";
import { copyRequestImages, deleteImages, deleteRequestImages } from "./storage.ts";

export type SellRequest = SellInput & { id: number; images: string[]; status: RequestStatus; bikeId: number | null; createdAt: Date };

/** شبكات الجوال يتشارك فيها كثيرون عنوانًا واحدًا، فحد العنوان أوسع من حد الرقم */
const LIMITS = { ipPerHour: 6, phonePerDay: 3, allPerHour: 40 };

/** يحجز محاولة إرسال. القفل يمنع الطلبات المتزامنة من تجاوز الحد */
export async function reserveAttempt(ipHash: string, phone: string): Promise<boolean> {
  return client().begin(async (sql) => {
    await sql`select pg_advisory_xact_lock(7301)`;
    await sql`delete from sell_attempts where created_at < now() - interval '1 day'`;
    const [n] = await sql`
      select
        count(*) filter (where ip_hash = ${ipHash} and created_at > now() - interval '1 hour')::int as ip,
        count(*) filter (where phone = ${phone})::int as phone,
        count(*) filter (where created_at > now() - interval '1 hour')::int as total
      from sell_attempts`;
    if (n.ip >= LIMITS.ipPerHour || n.phone >= LIMITS.phonePerDay || n.total >= LIMITS.allPerHour) return false;
    await sql`insert into sell_attempts (ip_hash, phone) values (${ipHash}, ${phone})`;
    return true;
  });
}

export async function insertRequest(r: SellInput, images: string[]): Promise<number> {
  const sql = client();
  const [row] = await sql`insert into sell_requests ${sql({
    name: r.name, phone: r.phone, brand: r.brand, model: r.model, year: r.year, mileage_km: r.mileageKm, engine_cc: r.engineCc,
    state: r.state, asking_price: r.askingPrice, notes: r.notes, images,
  })} returning id`;
  return row.id;
}

export async function listRequests(): Promise<SellRequest[]> {
  return client()<SellRequest[]>`
    select id, name, phone, brand, model, year, mileage_km as "mileageKm", engine_cc as "engineCc", state,
      asking_price as "askingPrice", notes, images, status, bike_id as "bikeId", created_at as "createdAt"
    from sell_requests order by (status = 'new') desc, created_at desc, id desc`;
}

export async function countNewRequests(): Promise<number> {
  const [row] = await client()`select count(*)::int as n from sell_requests where status = 'new'`;
  return row.n;
}

export async function setRequestStatus(id: number, status: RequestStatus) {
  const sql = client();
  await sql`
    update sell_requests set status = ${status}, rejected_at = ${status === "rejected" ? sql`coalesce(rejected_at, now())` : sql`null`}
    where id = ${id}`;
}

export async function deleteRequest(id: number) {
  const [row] = await client()`delete from sell_requests where id = ${id} returning images`;
  if (row) await deleteRequestImages(row.images);
}

/** صور المرفوضة تُحذف بعد 30 يومًا، ويبقى نص الطلب */
export async function purgeRejectedImages() {
  const rows = await client()`
    update sell_requests r set images = '{}'
    from (select id, images from sell_requests where rejected_at < now() - interval '30 days' and images <> '{}' for update) old
    where r.id = old.id returning old.images`;
  await deleteRequestImages(rows.flatMap((r) => r.images as string[]));
}

/**
 * ينشئ مسودة دراجة من الطلب مرة واحدة فقط، والضغط الثاني يرجع نفس الدراجة.
 * السعر المطلوب وملاحظات البائع لا تنتقل، حتى لا تُنشر بالغلط.
 */
export async function convertRequest(id: number): Promise<number | undefined> {
  const [request] = await client()`select images from sell_requests where id = ${id}`;
  if (!request) return undefined;
  const copies = await copyRequestImages(request.images);
  let used = false;
  try {
    return await client().begin(async (sql) => {
      const [r] = await sql`select * from sell_requests where id = ${id} for update`;
      if (!r) return undefined;
      if (r.bike_id) return r.bike_id as number;
      const bikeId = await insertBike(
        {
          name: `${r.brand} ${r.model}`, brand: r.brand, model: r.model, type: "", condition: "used", year: r.year, showYear: true,
          availability: "available", featured: false, published: false, engineCc: r.engine_cc, mileageKm: r.mileage_km, gears: null,
          cooling: null, brakes: null, warranty: null, meter: null, security: null, wheels: null, videoUrl: null, price: null, priceHidden: false, colors: [], about: null, images: copies, extras: {},
        },
        sql,
      );
      await sql`update sell_requests set bike_id = ${bikeId}, status = 'bought', rejected_at = null where id = ${id}`;
      used = true;
      return bikeId;
    });
  } finally {
    if (!used) await deleteImages(copies);
  }
}
