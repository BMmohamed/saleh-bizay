import type { Metadata } from "next";
import Link from "next/link";
import { WhatsappLink } from "@/components/whatsapp-link";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "أسئلة متكررة" };

export default async function Page() {
  const faqs = (await getSettings()).faqs.filter((f) => f.a);
  return (
    <div className="wrap max-w-3xl pb-12 md:pb-20">
      <div className="py-6 md:py-10">
        <span aria-hidden className="mb-2 block h-0.5 w-10 bg-gold" />
        <h1 className="text-[28px] font-bold leading-tight md:text-[40px]">أسئلة متكررة</h1>
      </div>
      {faqs.length > 0 ? (
        <dl className="panel divide-y divide-line">
          {faqs.map((f) => (
            <div key={f.q} className="p-4 md:p-6">
              <dt className="font-semibold md:text-lg">{f.q}</dt>
              <dd className="mt-1.5 whitespace-pre-line text-sm leading-7 text-ink-soft md:text-base">{f.a}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-ink-soft">لم تُضف أسئلة بعد.</p>
      )}
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/bikes" className="btn-gold">تصفح الدراجات</Link>
        <WhatsappLink text="السلام عليكم" className="btn-line">عندي سؤال آخر</WhatsappLink>
      </div>
    </div>
  );
}
