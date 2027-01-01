"use server";

import { updateTag } from "next/cache";
import type { Errors } from "@/lib/bike-input";
import { BIKES_TAG } from "@/lib/data";
import { parseSpecs } from "@/lib/specs";
import { saveSpecs } from "@/lib/specs-db";

/** بدون تسجيل دخول: الرمز السري في الرابط هو الإذن، وsaveSpecs تتحقق منه */
export async function saveBikeSpecs(token: string, id: number, input: unknown): Promise<Errors | undefined> {
  const parsed = parseSpecs(input);
  if (!parsed.ok) return parsed.errors;
  if (!(await saveSpecs(token, id, parsed.data))) return { form: "لم يتم الحفظ. الرابط موقوف أو الدراجة لم تعد معروضة." };
  updateTag(BIKES_TAG);
}
