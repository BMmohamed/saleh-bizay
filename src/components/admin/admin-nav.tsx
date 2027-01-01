"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTransition } from "react";
import { ExternalLink, LogOut } from "lucide-react";
import { logout } from "@/app/(admin)/admin/actions";

export function AdminNav({ newRequests }: { newRequests: number }) {
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const tabs = [
    { href: "/admin", label: "الدراجات", active: pathname === "/admin" || pathname.startsWith("/admin/bikes") },
    { href: "/admin/requests", label: "الطلبات", active: pathname.startsWith("/admin/requests"), badge: newRequests },
    { href: "/admin/settings", label: "معلومات المعرض", active: pathname.startsWith("/admin/settings") },
  ];
  return (
    <header className="border-b border-gold/30 bg-obsidian text-white">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 md:px-6">
        <Image src="/brand.svg" alt="صالح البزيعي" width={621} height={267} sizes="110px" loading="eager" className="h-11 w-auto" />
        <div className="flex gap-1 text-sm font-medium">
          <a href="/" target="_blank" className="inline-flex min-h-11 items-center gap-1.5 px-2 hover:text-gold"><ExternalLink aria-hidden size={17} />الموقع</a>
          <button
            type="button"
            disabled={pending}
            // تحميل كامل حتى لا تبقى صفحات اللوحة محفوظة في المتصفح بعد الخروج
            onClick={() => start(async () => { await logout(); window.location.replace("/admin/login"); })}
            className="inline-flex min-h-11 items-center gap-1.5 px-2 hover:text-gold"
          >
            <LogOut aria-hidden size={17} />خروج
          </button>
        </div>
      </div>
      <nav aria-label="لوحة التحكم" className="mx-auto flex max-w-4xl gap-6 px-4 md:px-6">
        {tabs.map((t) => (
          <Link key={t.href} href={t.href} aria-current={t.active ? "page" : undefined} className="inline-flex min-h-12 items-center border-b-2 border-transparent font-medium text-mist aria-[current=page]:border-gold aria-[current=page]:text-white">
            {t.label}
            {t.badge ? <span className="mr-1.5 rounded-full bg-gold px-2 text-xs font-bold leading-5 text-obsidian">{t.badge}<span className="sr-only"> جديدة</span></span> : null}
          </Link>
        ))}
      </nav>
    </header>
  );
}
