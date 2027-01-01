import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/login-form";
import { isAdmin, needsSetup } from "@/lib/auth";

export const metadata: Metadata = { title: "الدخول" };

export default function Page() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-obsidian p-4">
      <Image src="/brand.svg" alt="صالح البزيعي" width={621} height={267} sizes="180px" loading="eager" className="mb-6 h-20 w-auto" />
      <div className="panel w-full max-w-sm p-5">
        <Suspense fallback={<p className="py-10 text-center text-sm text-ink-soft">لحظة…</p>}>
          <Form />
        </Suspense>
      </div>
    </main>
  );
}

async function Form() {
  if (await isAdmin()) redirect("/admin");
  return <LoginForm setup={await needsSetup()} />;
}
