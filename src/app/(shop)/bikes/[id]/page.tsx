import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BadgeCheck, Gauge, MessageCircle, Play, Route, Settings } from "lucide-react";
import { BikeRail } from "@/components/bike-card";
import { Gallery } from "@/components/gallery";
import { BikeBadge, SectionTitle } from "@/components/ui";
import { WhatsappLink } from "@/components/whatsapp-link";
import { conditionLabel, engineLabel, mileageLabel, priceLabel, priceMessage } from "@/lib/bikes";
import { getBike, getBikes, getSimilarBikes } from "@/lib/data";
import { type ExtraKey, extraFields } from "@/lib/bike-input";

// بعد كل حفظ يعيد Next بناء الصفحة وهو لا يعرف رقم الدراجة بعد. بدون هذا السطر يتوقف بخطأ 500
export const instant = false;

export async function generateStaticParams() {
  const bikes = await getBikes("all");
  // Next يطلب صفحة واحدة على الأقل حتى لو المعرض فارغ
  return bikes.length ? bikes.map(({ id }) => ({ id: String(id) })) : [{ id: "0" }];
}

export async function generateMetadata({ params }: PageProps<"/bikes/[id]">): Promise<Metadata> {
  const bike = await getBike((await params).id);
  if (!bike) return { title: "الدراجة غير موجودة" };
  const mileage = mileageLabel(bike);
  const description = `${bike.name}، ${conditionLabel(bike)}، ${engineLabel(bike)}${mileage ? `، ${mileage}` : ""}.`;
  const [image] = bike.images;
  // واتساب لا يعرض webp دائمًا، فالمشاركة لها نسخة jpg من أول صورة
  const url = image?.startsWith("/media/") ? image.replace("/media/", "/share/").replace(".webp", ".jpg") : "/share.jpg";
  return { title: bike.name, description, openGraph: { siteName: "صالح البزيعي", locale: "ar", type: "website", title: bike.name, description, images: [url] } };
}

export default async function Page({ params }: PageProps<"/bikes/[id]">) {
  const bike = await getBike((await params).id);
  if (!bike) notFound();
  const similar = await getSimilarBikes({ id: bike.id, type: bike.type, condition: bike.condition });
  const sold = bike.availability === "sold";

  const highlights = [
    { icon: BadgeCheck, label: "الحالة", value: conditionLabel(bike) },
    { icon: Gauge, label: "سعة المحرك", value: engineLabel(bike) },
    { icon: Settings, label: "ناقل الحركة", value: bike.gears },
    { icon: Route, label: "الممشى", value: mileageLabel(bike) },
  ];
  const specs = [
    ["الماركة", bike.brand],
    ["الموديل", bike.model],
    ["النوع", bike.type],
    ["نظام التبريد", bike.cooling],
    ["الفرامل", bike.brakes],
    ["نوع العجلات", bike.wheels],
    ["نوع العداد", bike.meter],
    ["نظام الأمان", bike.security],
    ["الضمان", bike.warranty],
    ["رقم الدراجة", bike.id],
  ].filter(([, value]) => value);

  const extras = (Object.keys(extraFields) as ExtraKey[]).filter((key) => bike.extras[key]);

  return (
    <div className="wrap pb-12 md:pb-20">
      <Link
        href={`/bikes/${bike.condition}`}
        className="inline-flex min-h-12 items-center gap-1.5 text-sm font-medium text-bronze hover:underline md:my-3"
      >
        <ArrowRight aria-hidden size={18} />
        {bike.condition === "new" ? "دراجات جديدة" : "دراجات مستعملة"}
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start lg:gap-10">
        <Gallery images={bike.images} name={bike.name} badge={<BikeBadge bike={bike} />} dimmed={sold} />

        <div className="flex flex-col gap-4 lg:sticky lg:top-26">
          <div>
            <span aria-hidden className="mb-2 block h-0.5 w-10 bg-gold" />
            <h1 className="text-[28px] font-bold leading-tight md:text-[40px]">{bike.name}</h1>
            <p className="mt-1 text-sm text-ink-soft md:text-base">{bike.brand} • {bike.type}</p>
          </div>

          <dl className="grid grid-cols-2 gap-2">
            {highlights.map(({ icon: Icon, label, value }) => value && (
              <div key={label} className="panel flex items-center gap-3 p-3">
                <Icon aria-hidden size={20} className="shrink-0 text-bronze" />
                <div>
                  <dt className="text-xs text-ink-soft">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              </div>
            ))}
          </dl>

          {bike.colors.length > 0 && (
            <div className="panel flex flex-wrap items-center gap-x-4 gap-y-2 p-4 text-sm">
              <span className="font-medium">{bike.condition === "new" ? "الألوان المتوفرة" : "اللون"}</span>
              {bike.colors.map((c) => (
                <span key={c.name} className="inline-flex items-center gap-1.5">
                  <span aria-hidden className="size-5 rounded-full ring-1 ring-line-strong" style={{ background: c.hex }} />
                  {c.name}
                </span>
              ))}
            </div>
          )}

          <div className="panel flex flex-col gap-3 p-4">
            {sold ? (
              <>
                <p className="font-semibold">هذه الدراجة مباعة</p>
                <a href="#similar" className="btn-gold">شاهد دراجات مشابهة</a>
              </>
            ) : (
              <>
                <p className="flex items-baseline justify-between gap-3">
                  <span className="text-sm text-ink-soft">السعر</span>
                  <span className="font-display text-2xl font-bold">{priceLabel(bike)}</span>
                </p>
                {bike.availability === "reserved" && (
                  <p className="rounded-sm bg-sand p-3 text-sm leading-6">الدراجة محجوزة حاليًا لزبون آخر، وقد تتوفر إذا أُلغي الحجز.</p>
                )}
                <WhatsappLink text={priceMessage(bike)} className="btn-gold">
                  <MessageCircle aria-hidden size={20} />
                  {bike.price ? "اسأل عن آخر سعر" : "اسأل عن السعر"}
                </WhatsappLink>
                <Link href="/#contact" className="btn-line">موقع المعرض وأوقات العمل</Link>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-10 md:mt-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section>
          <SectionTitle title="المواصفات الفنية" />
          <dl className="panel divide-y divide-line">
            {specs.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4 px-4 py-3">
                <dt className="text-sm text-ink-soft md:text-base">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        {(bike.about || bike.videoUrl) && (
          <section>
            <SectionTitle title="نبذة عن الدراجة" />
            <div className="panel flex flex-col items-start gap-3 p-4">
              {bike.about && <p className="whitespace-pre-line text-sm leading-7 text-ink-soft md:text-base md:leading-8">{bike.about}</p>}
              {bike.videoUrl && <a href={bike.videoUrl} target="_blank" rel="noopener" className="btn-line"><Play aria-hidden size={18} />شاهد الفيديو</a>}
            </div>
          </section>
        )}
        {extras.length > 0 && (
          <section>
            <SectionTitle title="حالة الدراجة" />
            <dl className="panel divide-y divide-line">
              {extras.map((key) => (
                <div key={key} className="px-4 py-3">
                  <dt className="text-sm text-ink-soft">{extraFields[key]}</dt>
                  <dd className="mt-0.5 whitespace-pre-line leading-7">{bike.extras[key]}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>

      {similar.length > 0 && (
        <section id="similar" className="mt-10 md:mt-16">
          <SectionTitle title="دراجات مشابهة" href="/bikes" />
          <BikeRail bikes={similar} />
        </section>
      )}
    </div>
  );
}
