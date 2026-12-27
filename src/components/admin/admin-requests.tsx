"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Bike, MessageCircle, Trash2 } from "lucide-react";
import { changeRequestStatus, removeRequest, requestToBike } from "@/app/(admin)/admin/actions";
import type { SellRequest } from "@/lib/sell-db";
import { requestStatuses, type RequestStatus } from "@/lib/sell-input";

type Row = Omit<SellRequest, "createdAt"> & { date: string };
const number = (n: number) => n.toLocaleString("en-US");

export function AdminRequests({ requests }: { requests: Row[] }) {
  const [filter, setFilter] = useState<RequestStatus | "all">("all");
  if (!requests.length) return <p className="panel p-6 text-ink-soft">لا توجد طلبات حتى الآن.</p>;
  const shown = requests.filter((r) => filter === "all" || r.status === filter);
  const filters = { all: "الكل", ...requestStatuses };
  return (
    <>
      <div role="group" aria-label="تصفية الطلبات" className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(filters) as (keyof typeof filters)[]).map((key) => (
          <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className="min-h-11 rounded-sm border border-line bg-card px-3 text-sm font-medium aria-pressed:border-gold aria-pressed:bg-gold">
            {filters[key]} ({key === "all" ? requests.length : requests.filter((r) => r.status === key).length})
          </button>
        ))}
      </div>
      {shown.length === 0 && <p className="text-ink-soft">لا توجد طلبات بهذه الحالة.</p>}
      <ul className="flex flex-col gap-4">{shown.map((r) => <RequestCard key={r.id} request={r} />)}</ul>
    </>
  );
}

function RequestCard({ request: r }: { request: Row }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const run = (action: () => Promise<unknown>) =>
    start(async () => {
      setError("");
      try {
        await action();
      } catch {
        setError("لم يتم التغيير. تأكد من الاتصال وجرّب مرة ثانية.");
      }
    });
  const message = `السلام عليكم ${r.name}، معك معرض صالح البزيعي بخصوص طلب بيع ${r.brand} ${r.model}، رقم الطلب ${r.id}`;
  const details = [
    ["السعر المطلوب", `${number(r.askingPrice)} ر.س`],
    ["الحالة", r.state],
    ["الممشى", `${number(r.mileageKm)} كم`],
    ["سعة المحرك", `${r.engineCc} سي سي`],
    ["السنة", r.year ?? "لم تُذكر"],
    ["التاريخ", r.date],
  ];
  return (
    <li aria-busy={pending} className={`panel p-4 transition-opacity ${pending ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="text-lg font-bold">{r.brand} {r.model}</h2>
        <span className="text-sm text-ink-soft">طلب رقم {r.id}</span>
      </div>
      <p className="text-sm">{r.name} • <a href={`tel:+${r.phone}`} dir="ltr" className="inline-flex min-h-11 items-center underline underline-offset-4">+{r.phone}</a></p>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {details.map(([label, value]) => (
          <div key={label}><dt className="text-xs text-ink-soft">{label}</dt><dd className="text-sm font-semibold">{value}</dd></div>
        ))}
      </dl>
      {r.notes && <p className="mt-3 whitespace-pre-line break-words rounded-sm bg-sand p-3 text-sm leading-7">{r.notes}</p>}
      {r.images.length > 0 && (
        <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {r.images.map((name, i) => (
            <li key={name}>
              <a href={`/admin/request-image/${name}`} target="_blank" className="block aspect-square overflow-hidden rounded-sm bg-sand">
                {/* صورة خاصة تحتاج تسجيل الدخول، فلا تمر على مُحسّن الصور العام */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/admin/request-image/${name}`} alt={`صورة ${i + 1} من طلب ${r.id}`} loading="lazy" className="size-full object-cover" />
              </a>
            </li>
          ))}
        </ul>
      )}
      <label className="mt-4 block text-sm font-medium">
        متابعة الطلب
        <select value={r.status} disabled={pending} onChange={(e) => { const value = e.target.value; run(() => changeRequestStatus(r.id, value)); }} className="field mt-1">
          {(Object.keys(requestStatuses) as RequestStatus[]).map((key) => <option key={key} value={key}>{requestStatuses[key]}</option>)}
        </select>
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={`https://wa.me/${r.phone}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener" className="btn-gold"><MessageCircle aria-hidden size={18} />راسل البائع</a>
        {r.bikeId ? (
          <Link href={`/admin/bikes/${r.bikeId}`} className="btn-line"><Bike aria-hidden size={18} />افتح الدراجة رقم {r.bikeId}</Link>
        ) : (
          <button type="button" disabled={pending} onClick={() => run(async () => { const id = await requestToBike(r.id); if (id) router.push(`/admin/bikes/${id}`); })} className="btn-line">
            <Bike aria-hidden size={18} />حوّلها إلى دراجة معروضة
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          aria-label={`حذف الطلب ${r.id}`}
          onClick={() => window.confirm(`حذف طلب ${r.name} رقم ${r.id} وصوره نهائيًا؟ لا يمكن التراجع.`) && run(() => removeRequest(r.id))}
          className="inline-flex size-11 items-center justify-center hover:text-danger"
        >
          <Trash2 aria-hidden size={18} />
        </button>
      </div>
      <p role="alert" className="mt-2 text-sm font-medium text-danger empty:hidden">{error}</p>
    </li>
  );
}
