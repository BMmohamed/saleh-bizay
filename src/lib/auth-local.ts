import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { client } from "./db.ts";

/** دخول النسخة المحلية. مع Supabase يعمل auth-supabase.ts مكانه */
export const SESSION_DAYS = 30;
export const MIN_PASSWORD = 8;

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => scrypt(password, salt, 64, (err, key) => (err ? reject(err) : resolve(key))));
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function hasAccount() {
  return (await client()`select 1 from admin_account`).length > 0;
}

/** تنجح مرة واحدة فقط، ولا تستبدل كلمة مرور موجودة */
export async function createAccount(password: string) {
  const salt = randomBytes(16);
  const hash = `${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
  return (await client()`insert into admin_account (password_hash) values (${hash}) on conflict do nothing returning 1`).length > 0;
}

/** تُحسب المحاولة قبل فحصها، حتى لا تتجاوز المحاولات المتزامنة الحد: 5 ثم انتظار دقيقة */
export async function checkPassword(password: string): Promise<"ok" | "wrong" | "locked"> {
  const sql = client();
  const [row] = await sql`
    update admin_account set
      failed = case when locked_until is null then failed + 1 else 1 end,
      locked_until = case when locked_until is null and failed + 1 >= 5 then now() + interval '1 minute' end
    where locked_until is null or locked_until < now()
    returning password_hash`;
  if (!row) return "locked";
  const [salt, key] = (row.password_hash as string).split(":").map((part) => Buffer.from(part, "hex"));
  if (!timingSafeEqual(await derive(password, salt), key)) return "wrong";
  await sql`update admin_account set failed = 0, locked_until = null`;
  return "ok";
}

export async function createSession() {
  const token = randomBytes(32).toString("base64url");
  const sql = client();
  await sql`delete from admin_sessions where expires_at < now()`;
  await sql`insert into admin_sessions (token_hash, expires_at) values (${hashToken(token)}, now() + ${SESSION_DAYS} * interval '1 day')`;
  return token;
}

export async function isValidSession(token: string) {
  return (await client()`select 1 from admin_sessions where token_hash = ${hashToken(token)} and expires_at > now()`).length > 0;
}

export async function deleteSession(token: string) {
  await client()`delete from admin_sessions where token_hash = ${hashToken(token)}`;
}
