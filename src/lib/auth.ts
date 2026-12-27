import "server-only";
import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import * as local from "./auth-local";
import * as hosted from "./auth-supabase";

const COOKIE = "admin_session";
const isLocal = () => process.env.LOCAL_DB === "1";
const backend = () => (isLocal() ? local : hosted);

/** إنشاء كلمة المرور من الصفحة مسموح في النسخة المحلية فقط. في Supabase تُنشأ من لوحته */
export const needsSetup = async () => isLocal() && !(await local.hasAccount());

export async function checkPassword(password: string) {
  if (isLocal()) return local.checkPassword(password);
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  return hosted.checkPassword(password, createHash("sha256").update(ip).digest("hex"));
}

export const isAdmin = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? backend().isValidSession(token) : false;
});

/** أول سطر في كل صفحة وكل عملية داخل لوحة التحكم */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function startSession() {
  (await cookies()).set(COOKIE, await backend().createSession(), {
    httpOnly: true,
    sameSite: "lax",
    // النسخة المحلية تُفتح من الجوال عبر http
    secure: !isLocal(),
    path: "/",
    maxAge: local.SESSION_DAYS * 86400,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await backend().deleteSession(token);
  jar.delete(COOKIE);
}
