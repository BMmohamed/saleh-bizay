"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Check } from "lucide-react";
import { saveBike } from "@/app/(admin)/admin/actions";
import { availabilities, type BikeInput, bikeTypes, type Errors, type ExtraKey, extraFields } from "@/lib/bike-input";
import { specOptions } from "@/lib/specs";
import { Choice, Section, TextField, Toggle, useUnsavedWarning } from "@/components/fields";
import { Photos } from "./photos";

const palette = [
  ["أسود", "#141414"], ["أبيض", "#F5F5F5"], ["رمادي", "#525252"], ["فضي", "#C0C0C0"], ["أحمر", "#991B1B"], ["أزرق", "#1D4ED8"],
  ["أخضر", "#166534"], ["أصفر", "#EAB308"], ["برتقالي", "#EA580C"], ["ذهبي", "#D4A13E"], ["برونزي", "#7A5234"],
].map(([name, hex]) => ({ name, hex }));

const empty: BikeInput = {
  name: "", brand: "", model: "", type: "", condition: "new", year: null, showYear: true, availability: "available", featured: false, published: true,
  engineCc: null, mileageKm: null, gears: null, cooling: null, brakes: null, warranty: null, meter: null, security: null, wheels: null, videoUrl: null, price: null, priceHidden: false,
  colors: [], about: null, images: [], extras: {},
};

const textKeys = ["name", "brand", "model", "type", "year", "engineCc", "mileageKm", "gears", "cooling", "brakes", "warranty", "meter", "security", "wheels", "videoUrl", "price", "about"] as const;
type Draft = Omit<BikeInput, (typeof textKeys)[number]> & Record<(typeof textKeys)[number], string>;

type Props = { id: number | null; initial?: BikeInput; brands: string[]; types: string[] };

/** يبدأ من جديد عند كل فتح، لأن Next يحتفظ بالصفحة السابقة مخفية */
export function BikeForm(props: Props) {
  return <Form key={useRouter().bfcacheId} {...props} />;
}

function Form({ id, initial = empty, brands, types: usedTypes }: Props) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState<Draft>(() => ({ ...initial, ...Object.fromEntries(textKeys.map((k) => [k, String(initial[k] ?? "")])) }) as unknown as Draft);
  const [errors, setErrors] = useState<Errors>({});
  const [dirty, setDirty] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, start] = useTransition();
  const [custom, setCustom] = useState({ name: "", hex: "#800020" });
  useUnsavedWarning(dirty);

  function update(change: (d: Draft) => Draft) {
    setDirty(true);
    setDraft(change);
  }
  const clearError = (key: string) => setErrors((all) => Object.fromEntries(Object.entries(all).filter(([k]) => k !== key && k !== "form")));
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    clearError(key);
    update((d) => ({ ...d, [key]: value }));
  };
  const bind = (key: (typeof textKeys)[number]) => ({ value: draft[key], onChange: (v: string) => set(key, v), error: errors[key] });
  const setExtra = (key: ExtraKey, change: Partial<{ on: boolean; text: string }>) => {
    clearError(key);
    update((d) => ({ ...d, extras: { ...d.extras, [key]: { on: false, text: "", ...d.extras[key], ...change } } }));
  };

  function save() {
    start(async () => {
      try {
        const result = await saveBike(id, draft);
        if (result.ok) {
          setDirty(false);
          router.push(`/admin?saved=${result.id}`);
          return;
        }
        setErrors(result.errors);
        requestAnimationFrame(() => {
          const field = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
          if (field && !result.errors.images) field.focus();
          else form.current?.scrollIntoView();
        });
      } catch {
        setErrors({ form: "لم يتم الحفظ. تأكد من الاتصال وجرّب مرة ثانية، معلوماتك باقية في الصفحة." });
      }
    });
  }

  const colors = [...palette, ...draft.colors.filter((c) => !palette.some((p) => p.name === c.name))];
  const typeOptions = [...new Set([...bikeTypes, ...usedTypes, draft.type].filter(Boolean))];
  const yearShown = draft.year && draft.showYear ? ` ${draft.year}` : "";

  return (
    <form ref={form} noValidate onSubmit={(e) => { e.preventDefault(); save(); }} className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{id ? `تعديل ${initial.name}` : "إضافة دراجة"}</h1>

      <Section title="الصور" hint="أول صورة هي الرئيسية في القوائم.">
        <Photos images={draft.images} onChange={(change) => { clearError("images"); update((d) => ({ ...d, images: change(d.images) })); }} onBusy={setUploading} error={errors.images} />
      </Section>

      <Section title="المعلومات الأساسية" hint="لا تُنشر الدراجة بدونها.">
        <TextField label="اسم الدراجة" placeholder="مثال: هوندا CB500F" {...bind("name")} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="الماركة" options={brands} {...bind("brand")} />
          <TextField label="الموديل" {...bind("model")} />
        </div>
        <Choice label="الحالة" options={{ new: "جديد", used: "مستعمل" }} value={draft.condition} onChange={(v) => set("condition", v)} />
        <TypeField options={typeOptions} {...bind("type")} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="سعة المحرك (سي سي)" numeric {...bind("engineCc")} />
          <TextField label="الممشى (كم)" numeric hint="اكتب 0 للجديدة" {...bind("mileageKm")} />
        </div>
        <Choice label="التوفر" options={availabilities} value={draft.availability} onChange={(v) => set("availability", v)} />
      </Section>

      <Section title="السعر والسنة">
        <TextField label="السعر (ل.س)" numeric {...bind("price")} />
        <Toggle label="إظهار السعر للزبائن" hint="إذا أطفأته يظهر «عند التواصل»" checked={!draft.priceHidden} onChange={(v) => set("priceHidden", !v)} />
        <TextField label="السنة (اختيارية)" numeric {...bind("year")} />
        <Toggle label="إظهار السنة" hint={`يراها الزبون: ${draft.condition === "new" ? "جديد" : "مستعمل"}${yearShown}`} checked={draft.showYear} onChange={(v) => set("showYear", v)} />
      </Section>

      <Section title="معلومات إضافية" hint="الفارغ منها لا يظهر للزبون.">
        <TextField label="نبذة عن الدراجة" rows={4} {...bind("about")} />
        <div role="group" aria-label="الألوان">
          <span className="mb-2 block text-sm font-medium">الألوان</span>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => {
              const on = draft.colors.some((x) => x.name === c.name);
              return (
                <button key={c.name} type="button" aria-pressed={on} onClick={() => set("colors", on ? draft.colors.filter((x) => x.name !== c.name) : [...draft.colors, c])} className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-line px-3 text-sm font-medium aria-pressed:border-bronze aria-pressed:bg-gold/20">
                  <span aria-hidden className="size-5 rounded-full ring-1 ring-line-strong" style={{ background: c.hex }} />
                  {c.name}
                  {on && <Check aria-hidden size={16} />}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex gap-2">
            <input type="color" aria-label="درجة اللون الآخر" value={custom.hex} onChange={(e) => setCustom({ ...custom, hex: e.target.value })} className="h-11 w-14 shrink-0 rounded-sm border border-line-strong bg-card p-1" />
            <input aria-label="اسم اللون الآخر" placeholder="لون آخر" value={custom.name} maxLength={30} onChange={(e) => setCustom({ ...custom, name: e.target.value })} className="field" />
            <button
              type="button"
              disabled={!custom.name.trim()}
              onClick={() => { const name = custom.name.trim(); set("colors", [...draft.colors.filter((c) => c.name !== name), { name, hex: custom.hex }]); setCustom({ ...custom, name: "" }); }}
              className="btn-line shrink-0 disabled:opacity-50"
            >
              أضف
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <TextField label="الغيارات" options={specOptions.gears} {...bind("gears")} />
          <TextField label="التبريد" options={specOptions.cooling} {...bind("cooling")} />
        </div>
        <TextField label="الفرامل" options={specOptions.brakes} {...bind("brakes")} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="نوع العجلات" options={specOptions.wheels} {...bind("wheels")} />
          <TextField label="نوع العداد" options={specOptions.meter} {...bind("meter")} />
        </div>
        <TextField label="نظام الأمان" options={specOptions.security} {...bind("security")} />
        <TextField label="الضمان" placeholder="مثال: سنتان من الوكيل" {...bind("warranty")} />
        <TextField label="رابط فيديو" type="url" ltr placeholder="https://" {...bind("videoUrl")} />
      </Section>

      <Section title="خانات اختيارية" hint="تظهر للزبون فقط إذا فعّلتها. إطفاء الخانة لا يحذف ما كتبته.">
        {(Object.keys(extraFields) as ExtraKey[]).map((key) => {
          const item = draft.extras[key];
          return (
            <div key={key}>
              <Toggle label={extraFields[key]} checked={item?.on ?? false} onChange={(on) => setExtra(key, { on })} />
              {item?.on && <TextField label={`${extraFields[key]}، ما يراه الزبون`} rows={2} value={item.text} onChange={(text) => setExtra(key, { text })} error={errors[key]} />}
            </div>
          );
        })}
      </Section>

      <Section title="الظهور في الموقع">
        <Toggle label="منشورة للزبائن" hint="أطفئها لتبقى مسودة عندك فقط" checked={draft.published} onChange={(v) => set("published", v)} />
        <Toggle label="في قسم المميزة" checked={draft.featured} onChange={(v) => set("featured", v)} />
      </Section>

      <div className="sticky bottom-0 z-10 -mx-4 border-t border-line bg-paper px-4 py-3 md:-mx-6 md:px-6">
        <p role="alert" className="mb-2 text-sm font-semibold text-danger empty:hidden">
          {errors.form ?? (Object.keys(errors).length > 0 ? `لم يتم الحفظ. راجع ${Object.keys(errors).length === 1 ? "الخانة المعلّمة" : "الخانات المعلّمة"} بالأحمر.` : "")}
        </p>
        <div className="flex gap-2">
          <button disabled={saving || uploading} className="btn-gold flex-1 disabled:opacity-60">
            {uploading ? "انتظر رفع الصور…" : saving ? "جارٍ الحفظ…" : draft.published ? "حفظ ونشر" : "حفظ كمسودة"}
          </button>
          <Link href="/admin" onNavigate={(e) => { if (dirty && !window.confirm("تخرج بدون حفظ؟")) e.preventDefault(); }} className="btn-line">إلغاء</Link>
        </div>
      </div>
    </form>
  );
}

function TypeField({ options, value, onChange, error }: { options: string[]; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <label className="text-sm font-medium">
      النوع
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined} className="field mt-1">
        <option value="">اختر النوع</option>
        {options.map((t) => <option key={t}>{t}</option>)}
      </select>
      {error && <span className="mt-1 block text-xs font-semibold text-danger">{error}</span>}
    </label>
  );
}
