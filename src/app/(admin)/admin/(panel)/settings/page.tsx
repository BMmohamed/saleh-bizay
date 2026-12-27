import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { requireAdmin } from "@/lib/auth";
import { querySettings } from "@/lib/db";

export const metadata: Metadata = { title: "معلومات المعرض" };

export default async function Page() {
  await requireAdmin();
  return <SettingsForm initial={await querySettings()} />;
}
