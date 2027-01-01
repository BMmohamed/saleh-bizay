import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Bike } from "@/lib/bikes";
import { conditionLabel } from "@/lib/bikes";

export function SectionTitle({ title, href }: { title: string; href?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3 md:mb-6">
      <div>
        <span aria-hidden className="mb-2 block h-0.5 w-10 bg-gold" />
        <h2 className="text-2xl font-bold leading-tight md:text-[32px]">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-bronze hover:underline">
          عرض الكل
          <span className="sr-only"> من {title}</span>
          <ArrowLeft aria-hidden size={16} />
        </Link>
      )}
    </div>
  );
}

/** شارة الصورة: المباعة والمحجوزة أهم للزبون من جديد/مستعمل */
export function BikeBadge({ bike }: { bike: Bike }) {
  const base = "absolute right-1.5 top-1.5 rounded-sm px-1.5 py-0.5 text-[10px] font-medium leading-4 md:right-2.5 md:top-2.5 md:px-2 md:py-1 md:text-xs";
  if (bike.availability === "sold") return <span className={`${base} bg-obsidian text-white ring-1 ring-white/40`}>مباعة</span>;
  if (bike.availability === "reserved") return <span className={`${base} bg-white text-ink ring-1 ring-line-strong`}>محجوزة</span>;
  return (
    <span className={`${base} ${bike.condition === "new" ? "bg-gold text-obsidian" : "bg-white text-ink ring-1 ring-line-strong"}`}>
      {conditionLabel(bike)}
    </span>
  );
}

/** القوس الذهبي المستوحى من خطوط الشعار */
export function Sweep({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden className={`h-5 w-full ${className}`} viewBox="0 0 358 20" fill="none" preserveAspectRatio="none">
      <path d="M358 17C240 3 110 3 0 17" stroke="#D3C4B1" vectorEffect="non-scaling-stroke" />
      <path d="M358 17C290 8 220 5 160 7" stroke="#D4A13E" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
