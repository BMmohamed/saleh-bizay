import type { Metadata } from "next";
import { BikeForm } from "@/components/admin/bike-form";
import { listAdminBikes } from "@/lib/admin-db";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "إضافة دراجة" };

export default async function Page() {
  await requireAdmin();
  const bikes = await listAdminBikes();
  return <BikeForm id={null} brands={[...new Set(bikes.map((b) => b.brand).filter(Boolean))]} types={bikes.map((b) => b.type)} />;
}
