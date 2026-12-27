import { exportAll } from "@/lib/admin-db";
import { isAdmin } from "@/lib/auth";

export async function GET() {
  if (!(await isAdmin())) return new Response("غير مصرح", { status: 401 });
  const data = await exportAll();
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="albuzaie-backup-${data.exportedAt.slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
