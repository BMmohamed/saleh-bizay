import { readImage } from "@/lib/storage";

export async function GET(_: Request, { params }: RouteContext<"/media/[name]">) {
  const image = await readImage((await params).name);
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
