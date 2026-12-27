import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Clock, MapPin, Phone } from "lucide-react";
import { BikeRail } from "@/components/bike-card";
import { SectionTitle, Sweep } from "@/components/ui";
import { WhatsappLink } from "@/components/whatsapp-link";
import { getBikes, getSettings } from "@/lib/data";
import { socials } from "@/lib/settings";
import { PENDING } from "@/lib/site";

const sections = [
  { href: "/bikes/new", label: "دراجات جديدة", image: "/bikes/cruiser.webp" },
  { href: "/bikes/used", label: "دراجات مستعملة", image: "/bikes/naked.webp" },
  { href: "/bikes/featured", label: "المميزة", image: "/bikes/sport.webp" },
];

export default async function Home() {
  const [featured, fresh, used, site] = await Promise.all([getBikes("featured"), getBikes("new"), getBikes("used"), getSettings()]);
  const rails = [
    { title: "المميزة", href: "/bikes/featured", bikes: featured },
    { title: "دراجات جديدة", href: "/bikes/new", bikes: fresh },
    { title: "دراجات مستعملة", href: "/bikes/used", bikes: used },
  ].filter((r) => r.bikes.length > 0);
  const accounts = (Object.keys(socials) as (keyof typeof socials)[]).filter((key) => site[key]);
  const contact = [
    { icon: MapPin, label: "العنوان", value: site.address },
    { icon: Clock, label: "ساعات العمل", value: site.hours },
    { icon: Phone, label: "رقم الهاتف", value: site.phone },
  ];

  return (
    <>
      <section className="relative isolate overflow-hidden bg-obsidian text-white">
        {/* الجوال: الصورة فوق والنص تحتها. الكمبيوتر: الصورة تملأ الخلفية والنص يمينها */}
        <div className="absolute inset-x-0 top-0 -z-10 h-[300px] md:h-full">
          <Image
            src="/bikes/hero.webp"
            alt=""
            fill
            preload
            fetchPriority="high"
            sizes="(min-width:768px) 100vw, 540px"
            className="object-cover object-[0%_70%]"
          />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-transparent md:bg-gradient-to-l md:via-obsidian/40" />
        </div>
        <div className="wrap flex flex-col pb-8 pt-[284px] md:min-h-[600px] md:justify-center md:py-8">
          <div className="max-w-xl">
            <span aria-hidden className="mb-4 block h-0.5 w-10 bg-gold" />
            <h1 className="text-[32px] font-extrabold leading-tight md:text-[56px] md:leading-[1.2]">دراجتك القادمة تبدأ من هنا</h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-mist md:text-lg md:leading-8">
              دراجات نارية جديدة ومستعملة. الصور والمواصفات والسعر أمامك، والتواصل عند آخر سعر.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-2 md:flex md:gap-4">
              <Link href="/bikes" className="btn-gold md:px-8">تصفح الدراجات</Link>
              <Link href="/#contact" className="btn border border-gold bg-obsidian/75 text-white hover:bg-gold hover:text-obsidian md:px-8">موقع المعرض</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap py-8 md:py-16">
        <SectionTitle title="تصفح الأقسام" />
        <ul className="grid grid-cols-3 gap-2 md:gap-6">
          {sections.map((s) => (
            <li key={s.href}>
              <Link href={s.href} className="group relative block h-28 overflow-hidden rounded-sm bg-obsidian text-white md:h-60">
                <Image src={s.image} alt="" fill sizes="(min-width:768px) 410px, 33vw" className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-obsidian/95 via-obsidian/30 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-1 p-2 text-xs font-medium leading-tight md:p-5 md:text-xl md:font-semibold">
                  {s.label}
                  <ArrowLeft aria-hidden className="size-4 shrink-0 text-gold md:size-6" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="wrap"><Sweep /></div>

      <div className="wrap flex flex-col gap-10 py-8 md:gap-16 md:py-14">
        {rails.map((r) => (
          <section key={r.href}><SectionTitle title={r.title} href={r.href} /><BikeRail bikes={r.bikes.slice(0, 4)} /></section>
        ))}
      </div>

      <section className="wrap pb-10 md:pb-16">
        <div className="flex flex-col items-start gap-4 rounded-sm bg-obsidian p-5 text-white md:flex-row md:items-center md:justify-between md:p-10">
          <div>
            <h2 className="text-2xl font-bold md:text-[32px]">عندك دراجة للبيع؟</h2>
            <p className="mt-1 text-sm leading-6 text-mist md:text-base">أرسل معلوماتها وصورها، ونتواصل معك إذا كانت مناسبة.</p>
          </div>
          <Link href="/sell" className="btn-gold md:px-8">بع دراجتك</Link>
        </div>
      </section>

      <section id="contact" className="wrap pb-12 pt-2 md:pb-20">
        <div className="panel grid overflow-hidden md:grid-cols-2">
          <div className="p-4 md:p-10">
            <SectionTitle title="تواصل معنا" />
            <p className="text-sm leading-6 text-ink-soft md:text-base">تفضل بزيارة المعرض لمعاينة الدراجات على الطبيعة.</p>
            <dl className="my-6 flex flex-col gap-4">
              {contact.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex gap-3">
                  <Icon aria-hidden size={20} className="mt-1 shrink-0 text-bronze" />
                  <div>
                    <dt className="text-xs text-ink-soft md:text-sm">{label}</dt>
                    <dd className="whitespace-pre-line text-sm font-medium md:text-base">
                      {value && label === "رقم الهاتف" ? <a href={`tel:${value.replace(/[^\d+]/g, "")}`} dir="ltr" className="underline underline-offset-4">{value}</a> : value || PENDING}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
            <WhatsappLink text="السلام عليكم" className="btn-gold w-full md:w-auto md:px-10">راسلنا على واتساب</WhatsappLink>
            {accounts.length > 0 && (
              <ul aria-label="حساباتنا" className="mt-3 flex flex-wrap gap-x-5">
                {accounts.map((key) => (
                  <li key={key}><a href={site[key]} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center text-sm font-medium text-bronze hover:underline">{socials[key]}</a></li>
                ))}
              </ul>
            )}
          </div>
          <div className="relative min-h-52 border-t border-line bg-sand md:border-r md:border-t-0">
            <svg aria-hidden className="absolute inset-0 size-full" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" fill="none">
              <path d="M0 60H400M0 130H400M0 200H400M80 0V240M180 0V240M330 0V240" stroke="#E5E2E1" strokeWidth="2" />
              <path d="M130 0C160 90 200 150 250 240M0 160C120 120 260 90 400 70" stroke="#D3C4B1" strokeWidth="4" />
              <circle cx="200" cy="120" r="22" fill="#D4A13E" fillOpacity=".25" stroke="#7C5800" />
              <circle cx="200" cy="120" r="7" fill="#7C5800" />
            </svg>
            {site.mapUrl ? (
              <a href={site.mapUrl} target="_blank" rel="noopener" className="btn-line absolute bottom-3 right-3 bg-card">افتح الموقع في الخريطة</a>
            ) : (
              <span className="panel absolute bottom-3 right-3 px-3 py-2 text-xs">الخريطة: {PENDING}</span>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
