"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import * as db from "@/lib/admin-db";
import { checkPassword, endSession, needsSetup, requireAdmin, startSession } from "@/lib/auth";
import { createAccount, MIN_PASSWORD } from "@/lib/auth-local";
import { type Errors, isAvailability, parseBike } from "@/lib/bike-input";
import { BIKES_TAG, SETTINGS_TAG } from "@/lib/data";
import * as sell from "@/lib/sell-db";
import { isRequestStatus } from "@/lib/sell-input";
import { parseSettings } from "@/lib/settings";
import { setFillLink } from "@/lib/specs-db";
import { deleteImages } from "@/lib/storage";

export type SaveResult = { ok: true; id?: number } | { ok: false; errors: Errors };

export async function login(_: string | undefined, form: FormData): Promise<string | undefined> {
  const password = String(form.get("password") ?? "").slice(0, 200);
  if (await needsSetup()) {
    if (password.length < MIN_PASSWORD) return `كلمة المرور قصيرة. اكتب ${MIN_PASSWORD} خانات أو أكثر.`;
    if (password !== form.get("confirm")) return "كلمتا المرور غير متطابقتين";
    if (!(await createAccount(password))) return "كلمة المرور موجودة من قبل. حدّث الصفحة وسجّل الدخول.";
  } else {
    const result = await checkPassword(password);
    if (result === "locked") return "محاولات كثيرة. انتظر قليلًا ثم جرّب.";
    if (result === "wrong") return "كلمة المرور غير صحيحة";
  }
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
}

const validId = (id: unknown): id is number => Number.isInteger(id) && (id as number) > 0 && (id as number) < 2 ** 31;

export async function saveBike(id: number | null, input: unknown): Promise<SaveResult> {
  await requireAdmin();
  const parsed = parseBike(input);
  if (!parsed.ok) return parsed;
  if (id === null) {
    const newId = await db.insertBike(parsed.data);
    updateTag(BIKES_TAG);
    return { ok: true, id: newId };
  }
  const removed = validId(id) ? await db.updateBike(id, parsed.data) : undefined;
  if (!removed) return { ok: false, errors: { form: "الدراجة غير موجودة، ربما حُذفت" } };
  updateTag(BIKES_TAG);
  await deleteImages(await db.unusedImages(removed));
  return { ok: true, id };
}

export async function changeAvailability(id: number, value: string) {
  await requireAdmin();
  if (!validId(id) || !isAvailability(value)) return;
  await db.setAvailability(id, value);
  updateTag(BIKES_TAG);
}

export async function changeFeatured(id: number, value: boolean) {
  await requireAdmin();
  if (!validId(id)) return;
  await db.setFeatured(id, value === true);
  updateTag(BIKES_TAG);
}

/** الإظهار يمر بنفس تحقق النموذج حتى لا تُنشر دراجة ناقصة */
export async function changePublished(id: number, value: boolean): Promise<string | undefined> {
  await requireAdmin();
  const bike = validId(id) ? await db.getAdminBike(id) : undefined;
  if (!bike) return "الدراجة غير موجودة";
  if (value === true) {
    const parsed = parseBike({ ...bike, published: true });
    if (!parsed.ok) return "أكمل المعلومات الأساسية أولًا من صفحة التعديل";
    await db.updateBike(id, parsed.data);
  } else await db.hideBike(id);
  updateTag(BIKES_TAG);
}

export async function removeBike(id: number) {
  await requireAdmin();
  if (!validId(id)) return;
  const images = await db.deleteBike(id);
  updateTag(BIKES_TAG);
  await deleteImages(await db.unusedImages(images));
}

export async function saveShop(input: unknown): Promise<SaveResult> {
  await requireAdmin();
  const parsed = parseSettings(input);
  if (!parsed.ok) return parsed;
  await db.saveSettings(parsed.data);
  updateTag(SETTINGS_TAG);
  // مدة ظهور المباعة في القوائم تتبع إعداد الحذف التلقائي
  updateTag(BIKES_TAG);
  return { ok: true };
}

/** يرجع رمز الرابط الجديد، أو null بعد الإيقاف */
export async function changeFillLink(on: boolean): Promise<string | null> {
  await requireAdmin();
  return setFillLink(on === true);
}

export async function changeRequestStatus(id: number, status: string) {
  await requireAdmin();
  if (!validId(id) || !isRequestStatus(status)) return;
  await sell.setRequestStatus(id, status);
  refresh();
}

export async function removeRequest(id: number) {
  await requireAdmin();
  if (!validId(id)) return;
  await sell.deleteRequest(id);
  refresh();
}

/** يرجع رقم المسودة الجديدة، أو الدراجة نفسها إذا حُوّل الطلب من قبل */
export async function requestToBike(id: number): Promise<number | undefined> {
  await requireAdmin();
  const bikeId = validId(id) ? await sell.convertRequest(id) : undefined;
  updateTag(BIKES_TAG);
  return bikeId;
}
