"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import type { NavLink } from "@/lib/site";

export function Header({ links }: { links: NavLink[] }) {
  const [open, setOpen] = useState(false);
  return (
    <header
      className="sticky top-0 z-50 border-b border-gold/30 bg-obsidian text-white"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <div className="wrap flex h-16 items-center justify-between gap-3 md:h-20">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
            className="-mr-2 inline-flex size-11 items-center justify-center rounded-sm hover:text-gold lg:hidden"
          >
            {open ? <X aria-hidden size={24} /> : <Menu aria-hidden size={24} />}
          </button>
          <Link href="/" onClick={() => setOpen(false)} aria-label="صالح البزيعي، الصفحة الرئيسية">
            <Image src="/brand.svg" alt="" width={621} height={267} sizes="130px" loading="eager" className="h-12 w-auto md:h-[60px]" />
          </Link>
        </div>
        <nav aria-label="التنقل الرئيسي" className="hidden gap-8 lg:flex">
          {links.map((n) => (
            <Link key={n.href} href={n.href} className="py-2 text-[15px] font-medium text-mist transition-colors hover:text-gold">
              {n.label}
            </Link>
          ))}
        </nav>
        <Link href="/bikes" onClick={() => setOpen(false)} className="btn-gold">
          تصفح الدراجات
        </Link>
      </div>
      <nav id="mobile-nav" aria-label="قائمة الجوال" hidden={!open} className="border-t border-white/10 lg:hidden">
        <ul className="wrap divide-y divide-white/10 py-2">
          {links.map((n) => (
            <li key={n.href}>
              <Link href={n.href} onClick={() => setOpen(false)} className="flex min-h-12 items-center font-medium hover:text-gold">
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
