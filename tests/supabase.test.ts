import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import * as auth from "../src/lib/auth-supabase.ts";
import { client, closeDb } from "../src/lib/db.ts";

/** يشغّل ملف Supabase على قاعدة مؤقتة فيها بدائل لجداول Supabase، وخادم دخول وهمي */
const server = createServer(async (req, res) => {
  let body = "";
  for await (const chunk of req) body += chunk;
  const json = (status: number, data: unknown) => res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(data));
  if (!req.url!.startsWith("/auth/v1/token")) return json(204, {});
  const { email, password } = JSON.parse(body);
  if (email !== "owner@test.local" || password !== "right-password") return json(400, { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" });
  json(200, { access_token: "a.b.c", refresh_token: "r", token_type: "bearer", expires_in: 3600, user: { id: "1", email } });
});

before(async () => {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  process.env.SUPABASE_URL = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  process.env.SUPABASE_PUBLISHABLE_KEY = "test";
  process.env.ADMIN_EMAIL = "Owner@test.local";
  await client().unsafe(`
    create role anon; create role authenticated; create schema auth; create schema storage;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, encrypted_password text);
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    grant all on all tables in schema public to anon, authenticated;
    insert into auth.users (email, encrypted_password) values ('owner@test.local', 'hash-1'), ('stranger@test.local', 'hash-2');`);
  await client().unsafe(`drop table admin_sessions; ${readFileSync("supabase/hosted/0004_access.sql", "utf8")}`);
});
after(async () => {
  server.close();
  await closeDb();
});

test("الصلاحيات: الواجهة العامة لا تقرأ ولا تكتب أي جدول", async () => {
  const open = await client()`
    select table_name, privilege_type from information_schema.role_table_grants
    where table_schema = 'public' and grantee in ('anon', 'authenticated', 'PUBLIC')`;
  assert.deepEqual([...open], []);
  const [bucket] = await client()`select public from storage.buckets where id = 'photos'`;
  assert.equal(bucket.public, false);
  const [bike] = await client()`select id from bikes where position(normalize_ar('رياضيه') in search_text) > 0 limit 1`;
  assert.ok(bike, "البحث يعمل بعد تقييد الدالة");
});

test("الدخول: القفل لكل عنوان ولا يقفل صاحب المحل", async () => {
  const tries = await Promise.all(Array.from({ length: 9 }, () => auth.checkPassword("wrong", "attacker")));
  assert.ok(tries.filter((t) => t === "wrong").length <= 5);
  for (let i = 0; i < 5; i++) await auth.checkPassword("wrong", "attacker");
  assert.equal(await auth.checkPassword("right-password", "attacker"), "locked");
  assert.equal(await auth.checkPassword("right-password", "owner"), "ok");
});

test("الجلسة: تنتهي بالخروج وبتغيير كلمة المرور", async () => {
  const [first, second] = [await auth.createSession(), await auth.createSession()];
  assert.equal(await auth.isValidSession(first), true);
  assert.equal(await auth.isValidSession("x"), false);
  await auth.deleteSession(first);
  assert.equal(await auth.isValidSession(first), false);
  assert.equal(await auth.isValidSession(second), true);
  await client()`update auth.users set encrypted_password = 'changed' where email = 'owner@test.local'`;
  assert.equal(await auth.isValidSession(second), false);
  process.env.ADMIN_EMAIL = "missing@test.local";
  await assert.rejects(auth.createSession());
});
