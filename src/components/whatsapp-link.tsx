import type { ComponentProps } from "react";
import { getSettings } from "@/lib/data";

/** بدون رقم يفتح واتساب ويطلب اختيار جهة الاتصال */
export async function WhatsappLink({ text, ...props }: { text: string } & Omit<ComponentProps<"a">, "href" | "target" | "rel">) {
  const { whatsapp } = await getSettings();
  return <a {...props} href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener" />;
}
