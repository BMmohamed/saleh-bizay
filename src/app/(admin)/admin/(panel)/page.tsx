import Link from "next/link";
import { Plus } from "lucide-react";
import { AdminBikes } from "@/components/admin/admin-bikes";
import { listAdminBikes } from "@/lib/admin-db";
import { requireAdmin } from "@/lib/auth";
import { missingFields } from "@/lib/bike-input";
import { querySettings } from "@/lib/db";
import { SOLD_DELETE_DAYS, SOLD_HIDE_DAYS } from "@/lib/settings";

const DAY = 86400_000;

function soldNote(soldAt: Date | null, now: number, deleteSold: boolean) {
  if (!soldAt) return undefined;
  const age = now - soldAt.getTime();
  if (!deleteSold) return age > SOLD_HIDE_DAYS * DAY ? "مباعة من أسبوعين، اختفت من القوائم" : undefined;
  if (age >= SOLD_DELETE_DAYS * DAY) return "مباعة من أسبوع، تُحذف خلال يوم";
  const date = new Date(soldAt.getTime() + SOLD_DELETE_DAYS * DAY).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "long", timeZone: "Asia/Riyadh" });
  return `تُحذف تلقائيًا بعد ${date}`;
}

export default async function Page({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const [bikes, { deleteSold }, { saved }] = await Promise.all([listAdminBikes(), querySettings(), searchParams]);
  const now = new Date().getTime();
  const savedBike = bikes.find((b) => String(b.id) === saved);
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">الدراجات</h1>
        <Link href="/admin/bikes/new" className="btn-gold"><Plus aria-hidden size={18} />إضافة دراجة</Link>
      </div>
      {savedBike && (
        <p role="status" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-gold bg-gold/15 px-3 py-2 text-sm">
          <span>تم حفظ «{savedBike.name}»{savedBike.published ? "" : " كمسودة، ولا تظهر للزبائن"}</span>
          {savedBike.published && <a href={`/bikes/${savedBike.id}`} target="_blank" className="inline-flex min-h-9 items-center font-semibold underline underline-offset-4">شاهدها في الموقع</a>}
        </p>
      )}
      <AdminBikes
        bikes={bikes.map((b) => ({
          id: b.id, name: b.name, brand: b.brand, model: b.model, image: b.images[0], price: b.price, priceHidden: b.priceHidden,
          availability: b.availability, featured: b.featured, published: b.published, missing: missingFields(b),
          soldNote: soldNote(b.soldAt, now, deleteSold),
        }))}
      />
    </>
  );
}
