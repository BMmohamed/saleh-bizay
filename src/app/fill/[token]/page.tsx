import type { Metadata } from "next";
import { Suspense } from "react";
import { SpecsForm } from "@/components/specs-form";
import { listSpecs } from "@/lib/specs-db";

export const metadata: Metadata = { title: "تعبئة معلومات الدراجات", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function Page({ params }: PageProps<"/fill/[token]">) {
  return (
    <>
      <header className="bg-obsidian py-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand.svg" alt="صالح البزيعي" width={621} height={267} draggable={false} className="mx-auto h-12 w-auto" />
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-16 pt-5">
        <Suspense fallback={<p className="py-10 text-ink-soft">جارٍ التحميل…</p>}><Content params={params} /></Suspense>
      </main>
    </>
  );
}

async function Content({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const bikes = await listSpecs(token);
  if (!bikes) {
    return (
      <div className="py-10">
        <h1 className="text-2xl font-bold">الرابط لا يعمل</h1>
        <p className="mt-2 leading-7 text-ink-soft">قد يكون المعرض أوقفه أو غيّره. اطلب منه الرابط الجديد.</p>
      </div>
    );
  }
  return <SpecsForm token={token} bikes={bikes} />;
}
