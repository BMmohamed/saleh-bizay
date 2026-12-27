import { createHash } from "node:crypto";
import { after } from "next/server";
import { insertRequest, purgeRejectedImages, reserveAttempt } from "@/lib/sell-db";
import { MAX_REQUEST_BYTES, MAX_REQUEST_IMAGES, parseSell } from "@/lib/sell-input";
import { deleteRequestImages, saveRequestImage } from "@/lib/storage";

const fail = (status: number, errors: Record<string, string>) => Response.json({ errors }, { status });

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? Infinity) > MAX_REQUEST_BYTES) return fail(413, { form: "الصور كبيرة. احذف بعضها وأرسل مرة ثانية." });
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, { form: "لم يصل الطلب كاملًا. أرسله مرة ثانية." });
  }
  // خانة لا يراها الزائر. البرامج الآلية تعبئها، فنرد عليها كأن الطلب وصل
  if (form.get("website")) return Response.json({ id: 1000 });

  const parsed = parseSell(Object.fromEntries(form));
  const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  const errors = parsed.ok ? {} : parsed.errors;
  if (!files.length) errors.photos = "أضف صورة واحدة على الأقل";
  if (files.length > MAX_REQUEST_IMAGES) errors.photos = `الحد الأقصى ${MAX_REQUEST_IMAGES} صور`;
  if (!parsed.ok || Object.keys(errors).length) return fail(422, errors);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!(await reserveAttempt(createHash("sha256").update(ip).digest("hex"), parsed.data.phone))) {
    return fail(429, { form: "وصلتنا طلبات كثيرة. جرّب لاحقًا." });
  }

  const images: string[] = [];
  try {
    for (const file of files) {
      const name = await saveRequestImage(Buffer.from(await file.arrayBuffer()));
      if (!name) {
        await deleteRequestImages(images);
        return fail(415, { photos: "إحدى الصور غير صالحة. احذفها وجرّب صورة ثانية." });
      }
      images.push(name);
    }
    const id = await insertRequest(parsed.data, images);
    after(purgeRejectedImages);
    return Response.json({ id });
  } catch (error) {
    console.error("sell request failed", error);
    await deleteRequestImages(images);
    return fail(500, { form: "لم يصل الطلب. جرّب مرة ثانية بعد قليل." });
  }
}
