// يفحص الاتصال الحقيقي بـ Supabase: npm run supabase:check. لا يطبع أي مفتاح أو كلمة مرور، ويحذف كل ما أنشأه
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { createSession, deleteSession, isValidSession } from "../src/lib/auth-supabase.ts";
import { client, closeDb, queryBikes, queryFacets, querySettings } from "../src/lib/db.ts";
import { copyRequestImages, deleteImages, deleteRequestImages, readImage, readRequestImage, saveRequestImage } from "../src/lib/storage.ts";
import { PHOTOS_BUCKET } from "../src/lib/storage-backend.ts";

let failed = 0;
async function check(name: string, run: () => Promise<unknown>) {
  try {
    if ((await run()) === false) throw new Error("النتيجة غير متوقعة");
    console.log(`✓ ${name}`);
  } catch (error) {
    failed++;
    console.log(`✗ ${name}: ${error instanceof Error ? error.message || (error as { code?: string }).code : error}`);
  }
}

const shapes: Record<string, RegExp> = {
  DATABASE_URL: /^postgres(ql)?:\/\/[^:]+:(?!\[)[^@]+@[^/]+\.pooler\.supabase\.com:6543\//,
  SUPABASE_URL: /^https:\/\/[a-z]+\.supabase\.co$/,
  SUPABASE_PUBLISHABLE_KEY: /^sb_publishable_/,
  SUPABASE_SECRET_KEY: /^sb_secret_/,
  ADMIN_EMAIL: /^\S+@\S+$/,
};
const bad = Object.keys(shapes).filter((key) => !shapes[key].test(process.env[key] ?? ""));
if (bad.length) {
  console.log(`✗ راجع هذه الأسطر في .env.supabase.local: ${bad.join("، ")}`);
  process.exit(1);
}

await check("القاعدة: قراءة الدراجات والبحث", async () => (await queryBikes("all", { q: "رياضيه", sort: "newest" })).length >= 0);
await check("القاعدة: 20 استعلامًا معًا", () => Promise.all(Array.from({ length: 20 }, (_, i) => (i % 2 ? queryFacets("all") : querySettings()))));
await check("القاعدة: عملية متكاملة تُلغى بالكامل", async () => {
  const sql = client();
  const ip = `check-${randomUUID()}`;
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(7302)`;
    await tx`insert into login_attempts (ip_hash) values (${ip})`;
    throw new Error("rollback");
  }).catch((e) => { if (e.message !== "rollback") throw e; });
  return (await sql`select 1 from login_attempts where ip_hash = ${ip}`).length === 0;
});

const photo = await sharp({ create: { width: 800, height: 600, channels: 3, background: "#884400" } }).jpeg().toBuffer();
let name: string | undefined;
let copies: string[] = [];
await check("الصور: رفع صورة بائع وقراءتها", async () => {
  name = await saveRequestImage(photo);
  return Boolean(name && (await readRequestImage(name))?.length);
});
await check("الصور: مقفلة على الغرباء", async () => {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
  const stranger = createClient(SUPABASE_URL!, SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } }).storage.from(PHOTOS_BUCKET);
  const direct = await fetch(`${SUPABASE_URL}/storage/v1/object/public/${PHOTOS_BUCKET}/requests/${name}`);
  return Boolean(name) && !direct.ok && Boolean((await stranger.download(`requests/${name}`)).error);
});
await check("الصور: نسخها إلى دراجة", async () => {
  copies = await copyRequestImages(name ? [name, `${randomUUID()}.webp`] : []);
  return copies.length === 1 && Boolean((await readImage(copies[0].slice(7)))?.length);
});
await check("الصور: الحذف", async () => {
  if (name) await deleteRequestImages([name]);
  await deleteImages(copies);
  return Boolean(name && copies.length) && !(await readRequestImage(name!)) && !(await readImage(copies[0].slice(7)));
});
await check("الدخول: حساب صاحب المحل موجود والجلسة تعمل", async () => {
  const token = await createSession();
  const valid = await isValidSession(token);
  await deleteSession(token);
  return valid && !(await isValidSession(token));
});

await closeDb();
console.log(failed ? `\nفشل ${failed}` : "\nكل شيء يعمل");
process.exit(failed ? 1 : 0);
