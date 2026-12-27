import Link from "next/link";
import { Suspense } from "react";
import { getBikes, getFacets } from "@/lib/data";
import type { BikeScope } from "@/lib/db";
import { parseFilters, type RawParams } from "@/lib/filters";
import { BikeCard } from "./bike-card";
import { BikeFilters } from "./bike-filters";

type Props = { scope: BikeScope; title: string; text: string; searchParams: Promise<RawParams> };

export async function BikesPage({ scope, title, text, searchParams }: Props) {
  const facets = await getFacets(scope);
  return (
    <div className="wrap pb-12 md:pb-20">
      <div className="py-6 md:py-10">
        <span aria-hidden className="mb-2 block h-0.5 w-10 bg-gold" />
        <h1 className="text-[28px] font-bold leading-tight md:text-[40px]">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-ink-soft md:text-base">{text}</p>
      </div>
      <Suspense fallback={<p className="min-h-dvh py-10 text-ink-soft">جارٍ تحميل الدراجات…</p>}>
        <BikeFilters facets={facets}>
          <Results scope={scope} searchParams={searchParams} />
        </BikeFilters>
      </Suspense>
    </div>
  );
}

async function Results({ scope, searchParams }: Pick<Props, "scope" | "searchParams">) {
  const bikes = await getBikes(scope, parseFilters(await searchParams));
  return (
    <>
      <p role="status" className="mb-3 text-sm text-ink-soft">عدد الدراجات: {bikes.length}</p>
      {bikes.length > 0 ? (
        <ul className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
          {bikes.map((b) => (
            <li key={b.id}><BikeCard bike={b} sizes="(min-width:1024px) 300px, (min-width:768px) 33vw, 50vw" /></li>
          ))}
        </ul>
      ) : (
        <div className="panel flex flex-col items-start gap-3 p-6 md:p-10">
          <h2 className="text-xl font-bold">لا توجد دراجات بهذه المواصفات</h2>
          <p className="text-sm text-ink-soft md:text-base">جرّب توسيع السعر أو السنة، أو شاهد كل الموجود في المعرض.</p>
          <Link href="/bikes" className="btn-gold">عرض كل الدراجات</Link>
        </div>
      )}
    </>
  );
}
