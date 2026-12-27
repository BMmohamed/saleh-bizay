import type { ReactNode } from "react";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { isAdmin } from "@/lib/auth";
import { countNewRequests } from "@/lib/sell-db";

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={<div className="h-[113px] bg-obsidian" />}><Nav /></Suspense>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-10 pt-5 md:px-6">
        <Suspense fallback={<p className="py-10 text-ink-soft">جارٍ التحميل…</p>}>{children}</Suspense>
      </main>
    </>
  );
}

async function Nav() {
  return <AdminNav newRequests={(await isAdmin()) ? await countNewRequests() : 0} />;
}
