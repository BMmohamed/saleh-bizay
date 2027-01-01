import type { Metadata } from "next";
import { FillLink } from "@/components/admin/fill-link";
import { SettingsForm } from "@/components/admin/settings-form";
import { requireAdmin } from "@/lib/auth";
import { querySettings } from "@/lib/db";
import { getFillToken } from "@/lib/specs-db";

export const metadata: Metadata = { title: "معلومات المعرض" };

export default async function Page() {
  await requireAdmin();
  const [settings, token] = await Promise.all([querySettings(), getFillToken()]);
  return (
    <>
      <FillLink key={token} initial={token} />
      <SettingsForm initial={settings} />
    </>
  );
}
