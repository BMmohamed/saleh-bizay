"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import { saveShop } from "@/app/(admin)/admin/actions";
import type { Errors } from "@/lib/bike-input";
import { type Settings, SOLD_DELETE_DAYS, SOLD_HIDE_DAYS, socials } from "@/lib/settings";
import { Section, TextField, Toggle, useUnsavedWarning } from "@/components/fields";

export function SettingsForm({ initial }: { initial: Settings }) {
  return <Form key={useRouter().bfcacheId} initial={initial} />;
}

function Form({ initial }: { initial: Settings }) {
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "dirty" | "saved">("idle");
  const [saving, start] = useTransition();
  useUnsavedWarning(state === "dirty");

  function update(change: Partial<Settings>) {
    setState("dirty");
    setDraft((d) => ({ ...d, ...change }));
  }
  const bind = (key: Exclude<keyof Settings, "faqs" | "deleteSold">) => ({ value: draft[key], onChange: (v: string) => update({ [key]: v }), error: errors[key] });
  const setFaq = (i: number, change: Partial<Settings["faqs"][number]>) => update({ faqs: draft.faqs.map((f, n) => (n === i ? { ...f, ...change } : f)) });

  function save() {
    start(async () => {
      try {
        const result = await saveShop(draft);
        setErrors(result.ok ? {} : result.errors);
        if (result.ok) setState("saved");
      } catch {
        setErrors({ form: "لم يتم الحفظ. تأكد من الاتصال وجرّب مرة ثانية." });
      }
    });
  }

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); save(); }} className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">معلومات المعرض</h1>

      <Section title="التواصل">
        <TextField label="رقم واتساب" type="tel" ltr placeholder="09XXXXXXXX" hint="تصل عليه رسائل كل الدراجات" {...bind("whatsapp")} />
        <TextField label="رقم الهاتف" type="tel" ltr hint="يظهر في قسم التواصل" {...bind("phone")} />
        <TextField label="العنوان" {...bind("address")} />
        <TextField label="رابط الموقع في خرائط Google" type="url" ltr placeholder="https://maps.app.goo.gl/…" {...bind("mapUrl")} />
        <TextField label="أوقات العمل" rows={2} placeholder="السبت إلى الخميس، 4 عصرًا إلى 10 مساءً" {...bind("hours")} />
      </Section>

      <Section title="حسابات التواصل الاجتماعي" hint="الصق رابط الحساب. الفارغ لا يظهر في الموقع.">
        {(Object.keys(socials) as (keyof typeof socials)[]).map((key) => (
          <TextField key={key} label={socials[key]} type="url" ltr placeholder="https://" {...bind(key)} />
        ))}
      </Section>

      <Section title="الأسئلة المتكررة" hint="السؤال بدون جواب لا يظهر للزبائن.">
        {draft.faqs.map((f, i) => (
          <div key={i} className="flex flex-col gap-3 border-b border-line pb-4">
            <TextField label={`السؤال ${i + 1}`} value={f.q} onChange={(q) => setFaq(i, { q })} error={errors[`faq${i}`]} />
            <TextField label="الجواب" rows={2} value={f.a} onChange={(a) => setFaq(i, { a })} />
            <button type="button" onClick={() => update({ faqs: draft.faqs.filter((_, n) => n !== i) })} className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-medium text-danger">
              <Trash2 aria-hidden size={16} />حذف السؤال
            </button>
          </div>
        ))}
        <button type="button" onClick={() => update({ faqs: [...draft.faqs, { q: "", a: "" }] })} className="btn-line"><Plus aria-hidden size={18} />إضافة سؤال</button>
      </Section>

      <Section title="الدراجات المباعة">
        <Toggle
          label="حذف تلقائي بعد أسبوع من البيع"
          hint={draft.deleteSold
            ? `تُحذف الدراجة وصورها نهائيًا بعد ${SOLD_DELETE_DAYS} أيام، ولا يمكن استرجاعها. يشمل المباعة سابقًا.`
            : `لا يُحذف شيء. تختفي المباعة من القوائم بعد ${SOLD_HIDE_DAYS} يومًا وتبقى عندك هنا.`}
          checked={draft.deleteSold}
          onChange={(deleteSold) => update({ deleteSold })}
        />
      </Section>

      <Section title="نسخة احتياطية" hint="ملف فيه بيانات كل الدراجات والطلبات ومعلومات المعرض. فيه أرقام البائعين، فاحفظه عندك فقط. الصور نفسها غير مشمولة.">
        <a href="/admin/backup" download className="btn-line"><Download aria-hidden size={18} />تنزيل النسخة</a>
      </Section>

      <div className="sticky bottom-0 z-10 -mx-4 border-t border-line bg-paper px-4 py-3 md:-mx-6 md:px-6">
        <p role="alert" className="mb-2 text-sm font-semibold text-danger empty:hidden">
          {errors.form ?? (Object.keys(errors).length ? "لم يتم الحفظ. راجع الخانات المعلّمة بالأحمر." : "")}
        </p>
        <p role="status" className="mb-2 text-sm font-semibold text-bronze empty:hidden">{state === "saved" ? "تم الحفظ، وظهر التغيير في الموقع." : ""}</p>
        <button disabled={saving} className="btn-gold w-full disabled:opacity-60">{saving ? "جارٍ الحفظ…" : "حفظ"}</button>
      </div>
    </form>
  );
}
