import Image from "next/image";
import Link from "next/link";
import { getSettings } from "@/lib/data";
import type { NavLink } from "@/lib/site";

export async function Footer({ nav }: { nav: NavLink[] }) {
  const hasFaq = (await getSettings()).faqs.some((f) => f.a);
  const links = hasFaq ? [...nav, { href: "/faq", label: "أسئلة متكررة" }] : nav;
  return (
    <footer className="bg-obsidian text-mist">
      <div className="wrap flex flex-col gap-8 py-10 md:flex-row md:items-center md:justify-between">
        <Image src="/brand.svg" alt="صالح البزيعي" width={621} height={267} sizes="150px" className="h-[72px] w-auto self-start" />
        <nav aria-label="روابط سريعة">
          <ul className="grid grid-cols-2 gap-x-8 md:flex">
            {links.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="inline-flex min-h-11 items-center text-sm hover:text-gold">{n.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="wrap text-xs">
        <div className="flex flex-wrap items-center justify-between gap-x-6 border-t border-white/10 py-2">
          <p className="py-3">© 2026 صالح البزيعي. جميع الحقوق محفوظة.</p>
          <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-gold">سياسة الخصوصية</Link>
        </div>
      </div>
    </footer>
  );
}
