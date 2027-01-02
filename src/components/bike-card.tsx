import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { type Bike, conditionLabel, engineLabel, mileageLabel, priceLabel, priceMessage } from "@/lib/bikes";
import { BikeBadge } from "./ui";
import { WhatsappLink } from "./whatsapp-link";

export function BikeCard({ bike, sizes }: { bike: Bike; sizes: string }) {
  const sold = bike.availability === "sold";
  const mileage = mileageLabel(bike);
  return (
    <article className="panel group relative flex h-full flex-col overflow-hidden transition-colors hover:border-bronze">
      <div className="relative aspect-[16/10] overflow-hidden bg-obsidian">
        <Image
          src={bike.images[0]}
          alt=""
          fill
          sizes={sizes}
          className={`object-cover transition-transform duration-300 group-hover:scale-[1.03] ${sold ? "opacity-50 grayscale" : ""}`}
        />
        <BikeBadge bike={bike} />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-2.5 md:p-4">
        <h3 className="font-semibold leading-6 md:text-lg">
          {/* الرابط يغطي البطاقة كلها */}
          <Link href={`/bikes/${bike.id}`} className="after:absolute after:inset-0">
            {bike.name}
          </Link>
        </h3>
        <p className="flex flex-wrap gap-x-1.5 text-xs leading-5 text-ink-soft md:text-sm">
          {bike.availability !== "available" && <span>{conditionLabel(bike)} •</span>}
          <span>{engineLabel(bike)}{(bike.gears || mileage) && " •"}</span>
          {bike.gears && <span>{bike.gears}{mileage && " •"}</span>}
          {mileage && <span>{mileage}</span>}
        </p>
        <p className="text-xs text-ink-soft md:text-sm">
          السعر: <span className="font-semibold text-ink md:text-base">{priceLabel(bike)}</span>
        </p>
        {bike.condition === "new" && bike.colors.length > 0 && (
          <p className="flex items-center gap-1.5 text-xs text-ink-soft md:text-sm">
            الألوان:
            {bike.colors.map((c) => (
              <span key={c.name} role="img" aria-label={c.name} title={c.name} className="size-3 rounded-full ring-1 ring-line-strong" style={{ background: c.hex }} />
            ))}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between gap-1 pt-1.5">
          {sold ? (
            <span className="text-xs text-ink-soft md:text-sm">تم البيع</span>
          ) : (
            <WhatsappLink
              text={priceMessage(bike)}
              aria-label={`${bike.price ? "اسأل عن آخر سعر" : "اسأل عن السعر؟"} ${bike.name} عبر واتساب`}
              className="relative z-10 inline-flex min-h-10 items-center rounded-sm bg-gold px-3 text-xs font-semibold text-obsidian transition-colors hover:bg-[#e3b250] md:text-sm"
            >
              {bike.price ? "آخر سعر" : "السعر؟"}
            </WhatsappLink>
          )}
          <span aria-hidden className="inline-flex items-center gap-0.5 text-xs font-medium text-ink-soft group-hover:text-bronze md:text-sm">
            التفاصيل <ArrowLeft size={15} />
          </span>
        </div>
      </div>
    </article>
  );
}

/** سحب أفقي على الجوال، وشبكة على الكمبيوتر */
export function BikeRail({ bikes }: { bikes: Bike[] }) {
  return (
    <ul className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:px-0 lg:grid-cols-4">
      {bikes.map((b, i) => (
        <li key={b.id} className={`w-40 shrink-0 snap-start md:w-auto ${i >= bikes.length - (bikes.length % 3) && bikes.length > 3 ? "md:hidden lg:block" : ""}`}>
          <BikeCard bike={b} sizes="(min-width:1024px) 300px, (min-width:768px) 33vw, 160px" />
        </li>
      ))}
    </ul>
  );
}
