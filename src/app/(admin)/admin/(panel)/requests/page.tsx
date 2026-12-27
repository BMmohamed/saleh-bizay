import type { Metadata } from "next";
import { after } from "next/server";
import { AdminRequests } from "@/components/admin/admin-requests";
import { requireAdmin } from "@/lib/auth";
import { listRequests, purgeRejectedImages } from "@/lib/sell-db";

export const metadata: Metadata = { title: "الطلبات" };

const date = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Riyadh" });

export default async function Page() {
  await requireAdmin();
  const requests = await listRequests();
  after(purgeRejectedImages);
  return (
    <>
      <h1 className="mb-1 text-2xl font-bold">طلبات بيع الدراجات</h1>
      <p className="mb-4 text-sm leading-6 text-ink-soft">تصل من صفحة «بع دراجتك». صور الطلب المرفوض تُحذف بعد 30 يومًا.</p>
      <AdminRequests requests={requests.map(({ createdAt, ...r }) => ({ ...r, date: date.format(createdAt) }))} />
    </>
  );
}
