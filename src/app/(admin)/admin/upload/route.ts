import { isAdmin } from "@/lib/auth";
import { saveImage } from "@/lib/storage";

const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(request: Request) {
  if (!(await isAdmin())) return Response.json({ error: "انتهت الجلسة. سجّل الدخول من جديد." }, { status: 401 });
  if (Number(request.headers.get("content-length") ?? Infinity) > MAX_BYTES) return Response.json({ error: "الصورة كبيرة جدًا" }, { status: 413 });
  const src = await saveImage(Buffer.from(await request.arrayBuffer()));
  return src ? Response.json({ src }) : Response.json({ error: "الملف ليس صورة صالحة" }, { status: 415 });
}
