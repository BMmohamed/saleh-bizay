import { randomBytes } from "node:crypto";
import { client } from "./db.ts";
import type { Specs, SpecsBike } from "./specs.ts";

const tokenShape = /^[\w-]{32}$/;

export async function getFillToken(): Promise<string | null> {
  const [row] = await client()<{ token: string | null }[]>`select fill_token as token from shop_settings`;
  return row.token;
}

/** رابط جديد يُبطل القديم، والإيقاف يُبطله بدون بديل */
export async function setFillLink(on: boolean): Promise<string | null> {
  const token = on ? randomBytes(24).toString("base64url") : null;
  await client()`update shop_settings set fill_token = ${token}`;
  return token;
}

/** undefined = الرابط غير صحيح أو موقوف */
export async function listSpecs(token: unknown): Promise<SpecsBike[] | undefined> {
  if (typeof token !== "string" || !tokenShape.test(token)) return undefined;
  const sql = client();
  const [open] = await sql`select 1 from shop_settings where fill_token = ${token}`;
  if (!open) return undefined;
  const rows = await sql<SpecsBike[]>`
    select id, name, brand, model, type, condition, year, images[1] as image, engine_cc as "engineCc", mileage_km as "mileageKm", colors, video_url as "videoUrl", gears, cooling, brakes, wheels, meter, security, warranty, about
    from bikes where published and availability <> 'sold' order by id`;
  return [...rows];
}

/** فحص الرابط والحفظ في أمر واحد، فلا يُحفظ شيء بعد إيقافه */
export async function saveSpecs(token: unknown, id: unknown, s: Specs): Promise<boolean> {
  if (typeof token !== "string" || !tokenShape.test(token) || !Number.isInteger(id) || (id as number) < 1 || (id as number) >= 2 ** 31) return false;
  const sql = client();
  const rows = await sql`
    update bikes set name = ${s.name}, brand = ${s.brand}, model = ${s.model}, type = ${s.type}, condition = ${s.condition}, year = ${s.year},
      mileage_km = ${s.mileageKm}, colors = ${sql.json(s.colors)}, video_url = ${s.videoUrl}, engine_cc = ${s.engineCc}, gears = ${s.gears}, cooling = ${s.cooling}, brakes = ${s.brakes},
      wheels = ${s.wheels}, meter = ${s.meter}, security = ${s.security}, warranty = ${s.warranty}, about = ${s.about}
    where id = ${id as number} and published and availability <> 'sold' and exists (select 1 from shop_settings where fill_token = ${token})
    returning id`;
  return rows.length === 1;
}
