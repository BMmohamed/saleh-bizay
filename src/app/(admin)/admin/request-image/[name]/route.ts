import { isAdmin } from "@/lib/auth";
import { readRequestImage } from "@/lib/storage";

export async function GET(_: Request, { params }: RouteContext<"/admin/request-image/[name]">) {
  if (!(await isAdmin())) return new Response(null, { status: 401 });
  const image = await readRequestImage((await params).name);
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
