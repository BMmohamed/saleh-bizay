"use client";

import { useState, useTransition } from "react";
import { Copy } from "lucide-react";
import { changeFillLink } from "@/app/(admin)/admin/actions";
import { Section } from "@/components/fields";

/** رابط يعبّي منه المختص مواصفات الدراجات بدون تسجيل دخول */
export function FillLink({ initial }: { initial: string | null }) {
  const [token, setToken] = useState(initial);
  const [note, setNote] = useState("");
  const [busy, start] = useTransition();
  const url = `${process.env.NEXT_PUBLIC_SITE_URL}/fill/${token}`;
  const change = (on: boolean) => start(async () => {
    try {
      setToken(await changeFillLink(on));
      setNote(on ? "الرابط جاهز." : "توقف الرابط.");
    } catch {
      setNote("لم يتم التغيير. تأكد من الاتصال وجرّب مرة ثانية.");
    }
  });
  const copy = () => navigator.clipboard.writeText(url).then(() => setNote("نُسخ الرابط."), () => setNote("انسخ الرابط يدويًا."));
  return (
    <div className="mb-4">
      <Section title="رابط تعبئة المواصفات" hint="أرسله للمختص ليعبّي سعة المحرك والغيارات والتبريد والفرامل والضمان والنبذة بدون تسجيل دخول. كل من معه الرابط يستطيع تعديلها، فأوقفه بعد الانتهاء.">
        {token ? (
          <>
            <input readOnly dir="ltr" aria-label="رابط التعبئة" value={url} onFocus={(e) => e.target.select()} className="field" />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={copy} className="btn-gold"><Copy aria-hidden size={18} />نسخ الرابط</button>
              <button type="button" disabled={busy} onClick={() => change(false)} className="btn-line disabled:opacity-60">إيقاف الرابط</button>
            </div>
          </>
        ) : (
          <button type="button" disabled={busy} onClick={() => change(true)} className="btn-line self-start disabled:opacity-60">إنشاء رابط</button>
        )}
        <p role="status" className="text-sm font-semibold text-bronze empty:hidden">{note}</p>
      </Section>
    </div>
  );
}
