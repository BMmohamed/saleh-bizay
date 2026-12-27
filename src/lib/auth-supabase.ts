import { createHash, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { SESSION_DAYS } from "./auth-local.ts";
import { client } from "./db.ts";

/**
 * كلمة المرور عند Supabase Auth، والمسموح له بريد واحد فقط هو ADMIN_EMAIL.
 * أي حساب آخر يُنشأ في Supabase لا يفتح اللوحة.
 */
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const adminEmail = () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!email) throw new Error("ADMIN_EMAIL غير موجود");
  return email;
};

async function passwordMatches(password: string): Promise<"ok" | "wrong" | "locked"> {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) throw new Error("SUPABASE_URL أو SUPABASE_PUBLISHABLE_KEY غير موجود");
  const { auth } = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await auth.signInWithPassword({ email: adminEmail(), password });
  if (error?.status === 429) return "locked";
  if (error?.code === "invalid_credentials") return "wrong";
  if (error) throw error;
  // الجلسة عندنا في admin_sessions، فلا نترك جلسة ثانية مفتوحة عند Supabase
  await auth.signOut({ scope: "local" });
  return "ok";
}

/** 5 محاولات خاطئة كل 10 دقائق لكل عنوان. العدّ لكل عنوان حتى لا يقفل غريب الدخول على صاحب المحل */
export async function checkPassword(password: string, ipHash: string): Promise<"ok" | "wrong" | "locked"> {
  const sql = client();
  await sql`delete from login_attempts where created_at < now() - interval '10 minutes'`;
  // تُسجَّل المحاولة قبل العدّ حتى لا تتجاوز المحاولات المتزامنة الحد
  const [attempt] = await sql`insert into login_attempts (ip_hash) values (${ipHash}) returning id`;
  const [{ n }] = await sql`select count(*)::int as n from login_attempts where ip_hash = ${ipHash}`;
  const result = n > 5 ? "locked" : await passwordMatches(password);
  if (result === "ok") await sql`delete from login_attempts where ip_hash = ${ipHash}`;
  else if (result === "locked") await sql`delete from login_attempts where id = ${attempt.id}`;
  return result;
}

export async function createSession() {
  const token = randomBytes(32).toString("base64url");
  const sql = client();
  await sql`delete from admin_sessions where expires_at < now()`;
  const added = await sql`
    insert into admin_sessions (token_hash, user_id, password_mark, expires_at)
    select ${hashToken(token)}, id, md5(encrypted_password), now() + ${SESSION_DAYS} * interval '1 day'
    from auth.users where email = ${adminEmail()} returning 1`;
  if (!added.length) throw new Error("حساب ADMIN_EMAIL غير موجود");
  return token;
}

/** تغيير كلمة المرور أو حذف الحساب من Supabase يُخرج كل الأجهزة */
export async function isValidSession(token: string) {
  const rows = await client()`
    select 1 from admin_sessions s join auth.users u on u.id = s.user_id
    where s.token_hash = ${hashToken(token)} and s.expires_at > now()
      and s.password_mark = md5(u.encrypted_password) and u.email = ${adminEmail()}`;
  return rows.length > 0;
}

export async function deleteSession(token: string) {
  await client()`delete from admin_sessions where token_hash = ${hashToken(token)}`;
}
