"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Eye, EyeOff, Pencil, Star, Trash2 } from "lucide-react";
import { changeAvailability, changeFeatured, changePublished, removeBike } from "@/app/(admin)/admin/actions";
import { availabilities, type Availability } from "@/lib/bike-input";

type Row = {
  id: number; name: string; brand: string; model: string; image?: string; price: number | null; priceHidden: boolean;
  availability: Availability; featured: boolean; published: boolean; missing: string[]; expired: boolean;
};

export function AdminBikes({ bikes }: { bikes: Row[] }) {
  const [q, setQ] = useState("");
  const text = q.trim().toLowerCase();
  const shown = bikes.filter((b) => `${b.id} ${b.name} ${b.brand} ${b.model}`.toLowerCase().includes(text));
  if (!bikes.length) return <p className="panel p-6 text-ink-soft">لا توجد دراجات. ابدأ بإضافة أول دراجة.</p>;
  return (
    <>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="ابحث في دراجاتك" placeholder="ابحث بالاسم أو الرقم" className="field mb-3" />
      <p role="status" className="mb-3 text-sm text-ink-soft">عدد الدراجات: {shown.length}</p>
      <ul className="flex flex-col gap-3">{shown.map((b) => <BikeRow key={b.id} bike={b} />)}</ul>
    </>
  );
}

function BikeRow({ bike: b }: { bike: Row }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const run = (action: () => Promise<string | void | undefined>) =>
    start(async () => {
      setError("");
      try {
        const message = await action();
        if (message) setError(message);
      } catch {
        setError("لم يتم التغيير. تأكد من الاتصال وجرّب مرة ثانية.");
      }
    });
  const tool = "inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-medium hover:text-bronze";
  return (
    <li aria-busy={pending} className={`panel p-3 transition-opacity ${pending ? "opacity-60" : ""}`}>
      <div className="flex gap-3">
        <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-sm bg-sand">
          {b.image && <Image src={b.image} alt="" fill sizes="112px" className="object-cover" />}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold">{b.name}</h2>
          <p className="text-sm text-ink-soft">
            رقم {b.id} • {b.price ? `${b.price.toLocaleString("en-US")} ر.س${b.priceHidden ? " (مخفي)" : ""}` : "بدون سعر"}
          </p>
          {!b.published && <p className="mt-1 text-sm font-semibold text-danger">مخفية عن الزبائن</p>}
          {b.published && b.expired && <p className="mt-1 text-sm text-ink-soft">مباعة من أسبوعين، اختفت من القوائم</p>}
          {b.missing.length > 0 && <p className="mt-1 text-xs leading-5 text-ink-soft">ناقص: {b.missing.join("، ")}</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div role="group" aria-label={`توفر ${b.name}`} className="grid w-full grid-cols-3 overflow-hidden rounded-sm border border-line sm:w-72">
          {(Object.keys(availabilities) as Availability[]).map((key) => (
            <button key={key} type="button" disabled={pending} aria-pressed={b.availability === key} onClick={() => b.availability !== key && run(() => changeAvailability(b.id, key))} className="min-h-11 border-l border-line text-sm font-medium last:border-l-0 hover:bg-sand aria-pressed:bg-obsidian aria-pressed:text-white">
              {availabilities[key]}
            </button>
          ))}
        </div>
        <div className="-mx-2 flex flex-wrap">
          <Link href={`/admin/bikes/${b.id}`} className={tool}><Pencil aria-hidden size={17} />تعديل</Link>
          <button type="button" disabled={pending} aria-pressed={b.featured} onClick={() => run(() => changeFeatured(b.id, !b.featured))} className={tool}>
            <Star aria-hidden size={17} className={b.featured ? "fill-gold text-bronze" : ""} />مميزة
          </button>
          <button type="button" disabled={pending} onClick={() => run(() => changePublished(b.id, !b.published))} className={tool}>
            {b.published ? <EyeOff aria-hidden size={17} /> : <Eye aria-hidden size={17} />}{b.published ? "إخفاء" : "إظهار"}
          </button>
          <button
            type="button"
            disabled={pending}
            aria-label={`حذف ${b.name}`}
            onClick={() => window.confirm(`حذف «${b.name}» وصورها نهائيًا؟ لا يمكن التراجع. إذا تريدها ترجع لاحقًا، استخدم «إخفاء».`) && run(() => removeBike(b.id))}
            className={`${tool} hover:text-danger`}
          >
            <Trash2 aria-hidden size={17} />
          </button>
        </div>
      </div>
      <p role="alert" className="mt-2 text-sm font-medium text-danger empty:hidden">{error}</p>
    </li>
  );
}
