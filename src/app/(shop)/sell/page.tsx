import type { Metadata } from "next";
import { SellForm } from "@/components/sell-form";

export const metadata: Metadata = {
  title: "بع دراجتك",
  description: "أرسل معلومات دراجتك النارية وصورها إلى معرض صالح البزيعي، ونتواصل معك على واتساب.",
};

export default function Page() {
  return (
    <div className="wrap max-w-3xl pb-12 md:pb-20">
      <div className="py-6 md:py-10">
        <span aria-hidden className="mb-2 block h-0.5 w-10 bg-gold" />
        <h1 className="text-[28px] font-bold leading-tight md:text-[40px]">بع دراجتك</h1>
        <p className="mt-2 text-sm leading-6 text-ink-soft md:text-base">
          أرسل معلومات دراجتك وصورها، ونتواصل معك على واتساب إذا كانت مناسبة. معلوماتك وصورك يراها المعرض فقط.
        </p>
      </div>
      <SellForm />
    </div>
  );
}
