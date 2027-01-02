"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Camera, CircleCheck, X } from "lucide-react";
import type { Errors } from "@/lib/bike-input";
import { bikeStates, MAX_REQUEST_BYTES, MAX_REQUEST_IMAGES } from "@/lib/sell-input";
import { shrinkImage } from "@/lib/shrink";
import { Section, TextField, useUnsavedWarning } from "./fields";

const empty = { name: "", phone: "", brand: "", model: "", year: "", mileageKm: "", engineCc: "", state: "", askingPrice: "", notes: "", website: "" };
type Photo = { url: string; blob: Blob };

export function SellForm() {
  return <Form key={useRouter().bfcacheId} />;
}

function Form() {
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(empty);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState<"photos" | "send" | null>(null);
  const [sent, setSent] = useState<number | null>(null);
  useUnsavedWarning(sent === null && (photos.length > 0 || Object.values(draft).some(Boolean)));

  const clearError = (key: string) => setErrors((all) => Object.fromEntries(Object.entries(all).filter(([k]) => k !== key && k !== "form")));
  const bind = (key: keyof typeof empty) => ({
    value: draft[key],
    error: errors[key],
    onChange: (value: string) => { clearError(key); setDraft((d) => ({ ...d, [key]: value })); },
  });

  async function addPhotos(files: File[]) {
    setBusy("photos");
    clearError("photos");
    const room = MAX_REQUEST_IMAGES - photos.length;
    let problem = files.length > room ? `الحد الأقصى ${MAX_REQUEST_IMAGES} صور، والباقي لم يُضف` : "";
    for (const file of files.slice(0, room)) {
      try {
        const blob = await shrinkImage(file, 1280, 0.75);
        setPhotos((list) => [...list, { blob, url: URL.createObjectURL(blob) }]);
      } catch {
        problem = `${file.name}: صيغة الصورة غير مدعومة في هذا المتصفح`;
      }
    }
    if (problem) setErrors((all) => ({ ...all, photos: problem }));
    setBusy(null);
  }

  function removePhoto(photo: Photo) {
    URL.revokeObjectURL(photo.url);
    clearError("photos");
    setPhotos((list) => list.filter((p) => p !== photo));
  }

  function showErrors(next: Errors) {
    setErrors(next);
    requestAnimationFrame(() => {
      const field = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
      if (field) field.focus();
      else if (next.photos) input.current?.parentElement?.scrollIntoView({ block: "center" });
    });
  }

  async function send() {
    setBusy("send");
    try {
      let blobs = photos.map((p) => p.blob);
      // هامش لبقية الحقول
      if (blobs.reduce((sum, b) => sum + b.size, 0) > MAX_REQUEST_BYTES - 100_000) blobs = await Promise.all(blobs.map((b) => shrinkImage(b, 1000, 0.6)));
      const body = new FormData();
      for (const [key, value] of Object.entries(draft)) body.set(key, value);
      blobs.forEach((b, i) => body.append("photos", b, `${i + 1}.jpg`));
      const response = await fetch("/sell/submit", { method: "POST", body });
      const result = await response.json();
      if (response.ok) {
        photos.forEach((p) => URL.revokeObjectURL(p.url));
        setSent(result.id);
        window.scrollTo(0, 0);
      } else showErrors(result.errors ?? { form: "لم يصل الطلب. جرّب مرة ثانية." });
    } catch {
      setErrors({ form: "لم يصل الطلب. تأكد من الاتصال وجرّب مرة ثانية، معلوماتك باقية في الصفحة." });
    }
    setBusy(null);
  }

  if (sent !== null) {
    return (
      <div role="status" className="panel flex flex-col items-start gap-3 p-6 md:p-10">
        <CircleCheck aria-hidden size={36} className="text-bronze" />
        <h2 className="text-2xl font-bold">وصل طلبك</h2>
        <p className="text-lg">رقم الطلب: <strong>{sent}</strong></p>
        <p className="text-sm leading-6 text-ink-soft md:text-base">إذا كانت الدراجة مناسبة، نتواصل معك على واتساب. لا تحتاج ترسل الطلب مرة ثانية.</p>
        <Link href="/bikes" className="btn-gold">تصفح الدراجات</Link>
      </div>
    );
  }

  return (
    <form ref={form} noValidate onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex flex-col gap-4">
      <Section title="الدراجة">
        <div className="grid grid-cols-2 gap-3">
          <TextField label="الماركة" {...bind("brand")} />
          <TextField label="الموديل" {...bind("model")} />
          <TextField label="سعة المحرك (سي سي)" numeric {...bind("engineCc")} />
          <TextField label="الممشى (كم)" numeric {...bind("mileageKm")} />
          <TextField label="السنة (اختيارية)" numeric {...bind("year")} />
          <TextField label="السعر المطلوب (ل.س)" numeric {...bind("askingPrice")} />
        </div>
        <label className="text-sm font-medium">
          حالة الدراجة
          <select value={draft.state} onChange={(e) => bind("state").onChange(e.target.value)} aria-invalid={errors.state ? true : undefined} className="field mt-1">
            <option value="">اختر الحالة</option>
            {bikeStates.map((s) => <option key={s}>{s}</option>)}
          </select>
          {errors.state && <span className="mt-1 block text-xs font-semibold text-danger">{errors.state}</span>}
        </label>
        <TextField label="ملاحظات (اختيارية)" rows={3} placeholder="حوادث، تعديلات، صيانة، أو أي شيء يهمنا نعرفه" {...bind("notes")} />
      </Section>

      <Section title="الصور" hint={`من صورة إلى ${MAX_REQUEST_IMAGES}. صوّر الجانبين والعداد وأي خدوش.`}>
        <div>
          <input ref={input} type="file" accept="image/*" multiple tabIndex={-1} aria-hidden className="sr-only" onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) void addPhotos(files); }} />
          {photos.length > 0 && (
            <ul className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {photos.map((p, i) => (
                <li key={p.url} className="relative aspect-square overflow-hidden rounded-sm bg-sand">
                  {/* معاينة من جهاز المستخدم، لا تمر على الخادم */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={`صورة ${i + 1}`} className="size-full object-cover" />
                  <button type="button" onClick={() => removePhoto(p)} aria-label={`إزالة الصورة ${i + 1}`} className="absolute left-1 top-1 inline-flex size-11 items-center justify-center rounded-sm bg-obsidian/80 text-white hover:bg-danger">
                    <X aria-hidden size={18} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" disabled={busy !== null || photos.length >= MAX_REQUEST_IMAGES} onClick={() => input.current?.click()} className="btn min-h-14 w-full border border-dashed border-line-strong bg-paper hover:border-bronze hover:text-bronze disabled:opacity-60">
            <Camera aria-hidden size={20} />
            {busy === "photos" ? "جارٍ تجهيز الصور…" : photos.length ? "إضافة صور" : "صوّر أو اختر صورًا"}
          </button>
          <p role="alert" className="mt-2 text-sm font-semibold text-danger empty:hidden">{errors.photos}</p>
        </div>
      </Section>

      <Section title="بياناتك">
        <TextField label="الاسم" {...bind("name")} />
        <TextField label="رقم الجوال (واتساب)" type="tel" ltr placeholder="09XXXXXXXX" {...bind("phone")} />
        <div aria-hidden className="absolute -z-10 size-0 overflow-hidden">
          <input name="website" tabIndex={-1} autoComplete="off" value={draft.website} onChange={(e) => setDraft({ ...draft, website: e.target.value })} />
        </div>
      </Section>

      <p role="alert" className="text-sm font-semibold text-danger empty:hidden">
        {errors.form ?? (Object.keys(errors).length ? "راجع الخانات المعلّمة بالأحمر." : "")}
      </p>
      {/* في تبويب جديد حتى لا تضيع المعلومات المكتوبة */}
      <p className="text-sm text-ink-soft">
        نستخدم معلوماتك لتقييم الدراجة والتواصل معك. <a href="/privacy" target="_blank" className="inline-flex min-h-11 items-center text-bronze underline underline-offset-4">سياسة الخصوصية</a>
      </p>
      <button disabled={busy !== null} className="btn-gold min-h-12 disabled:opacity-60">{busy === "send" ? "جارٍ الإرسال…" : "إرسال الطلب"}</button>
    </form>
  );
}
