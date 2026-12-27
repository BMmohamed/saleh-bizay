import type { Metadata } from "next";
import Link from "next/link";
import { BikeForm } from "@/components/admin/bike-form";
import { listAdminBikes } from "@/lib/admin-db";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "تعديل دراجة" };

export default async function Page({ params }: PageProps<"/admin/bikes/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const bikes = await listAdminBikes();
  const bike = bikes.find((b) => String(b.id) === id);
  if (!bike) {
    return (
      <div className="panel flex flex-col items-start gap-3 p-6">
        <h1 className="text-xl font-bold">الدراجة غير موجودة</h1>
        <Link href="/admin" className="btn-gold">رجوع للدراجات</Link>
      </div>
    );
  }
  return <BikeForm id={bike.id} initial={bike} brands={[...new Set(bikes.map((b) => b.brand).filter(Boolean))]} types={bikes.map((b) => b.type)} />;
}
