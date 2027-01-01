import sharp from "sharp";
import { readImage } from "@/lib/storage";

/** نسخة jpg من صورة الدراجة، تظهر عند إرسال رابطها في واتساب */
export async function GET(_: Request, { params }: RouteContext<"/share/[name]">) {
  const { name } = await params;
  const image = name.endsWith(".jpg") && (await readImage(name.replace(/\.jpg$/, ".webp")));
  if (!image) return new Response(null, { status: 404 });
  const jpg = await sharp(image).resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpg), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" },
  });
}
