"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import { saveBikeSpecs } from "@/app/fill/[token]/actions";
import { bikeTypes, type Errors } from "@/lib/bike-input";
import { missingSpecs, type SpecKey, specKeys, specLabels, specOptions, type SpecsBike } from "@/lib/specs";
import { ColorPicker } from "./color-picker";
import { Choice, TextField, useUnsavedWarning } from "./fields";

const textKeys = [...specKeys, "name", "brand", "model", "type", "year", "engineCc", "mileageKm", "videoUrl", "about"] as const;
type TextKey = SpecKey | (typeof textKeys)[number];
type Draft = Record<TextKey, string> & Pick<SpecsBike, "condition" | "colors">;

export function SpecsForm({ token, bikes }: { token: string; bikes: SpecsBike[] }) {
  const [last, setLast] = useState<Draft>();
  const [onlyMissing, setOnlyMissing] = useState(false);
  const brands = [...new Set(bikes.map((b) => b.brand))].sort();
  const types = [...new Set([...bikeTypes, ...bikes.map((b) => b.type)])];
  const done = bikes.filter((b) => !missingSpecs(b).length).length;
  return (
    <>
      <h1 className="text-2xl font-bold">تعبئة معلومات الدراجات</h1>
      <p className="mt-1 text-sm leading-6 text-ink-soft">افتح الدراجة، اختر المعلومة أو اكتبها، ثم اضغط حفظ. تظهر في الموقع مباشرة، والخانة التي لا تعرفها اتركها فارغة.</p>
      <div className="sticky top-0 z-10 -mx-4 my-4 border-b border-line bg-paper px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <p role="status" className="font-semibold">{done === bikes.length ? "اكتملت كل الدراجات" : `اكتمل ${done} من ${bikes.length}`}</p>
          <button type="button" aria-pressed={onlyMissing} onClick={() => setOnlyMissing(!onlyMissing)} className="min-h-11 rounded-sm border border-line-strong px-3 text-sm font-medium aria-pressed:bg-obsidian aria-pressed:text-white">الناقصة فقط</button>
        </div>
        <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand"><div className="h-full bg-gold transition-[width]" style={{ width: `${bikes.length ? (done / bikes.length) * 100 : 0}%` }} /></div>
      </div>
      <ul className="flex flex-col gap-3">
        {bikes.map((b) => (
          // الإخفاء لا يزيل الدراجة، حتى لا يضيع ما كُتب فيها ولم يُحفظ
          <li key={b.id} hidden={onlyMissing && !missingSpecs(b).length}><BikeCard token={token} bike={b} brands={brands} types={types} last={last} onSaved={setLast} /></li>
        ))}
      </ul>
    </>
  );
}

type CardProps = { token: string; bike: SpecsBike; brands: string[]; types: string[]; last?: Draft; onSaved: (d: Draft) => void };

function BikeCard({ token, bike, brands, types, last, onSaved }: CardProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>({
    ...(Object.fromEntries(textKeys.map((k) => [k, String(bike[k] ?? "")])) as Record<TextKey, string>),
    condition: bike.condition, colors: bike.colors,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "dirty" | "saved">("idle");
  const [saving, start] = useTransition();
  useUnsavedWarning(state === "dirty");
  const missing = missingSpecs(bike);

  const update = (change: Partial<Draft>) => {
    setState("dirty");
    setErrors({});
    setDraft((d) => ({ ...d, ...change }));
  };
  const bind = (key: TextKey) => ({ value: draft[key], onChange: (v: string) => update({ [key]: v }), error: errors[key] });

  function save() {
    start(async () => {
      try {
        const failed = await saveBikeSpecs(token, bike.id, draft);
        setErrors(failed ?? {});
        if (failed) return;
        setState("saved");
        onSaved(draft);
      } catch {
        setErrors({ form: "لم يتم الحفظ. تأكد من الاتصال وجرّب مرة ثانية، ما كتبته باقٍ في الصفحة." });
      }
    });
  }

  return (
    <section className="panel overflow-hidden">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 p-3 text-right">
        <span className="relative h-16 w-24 shrink-0 overflow-hidden rounded-sm bg-sand">
          {bike.image && <Image src={bike.image} alt="" fill sizes="96px" className="object-cover" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-6">{bike.name}</span>
          <span className={`block text-xs leading-5 ${state === "dirty" ? "font-semibold text-danger" : "text-ink-soft"}`}>
            {state === "dirty" ? "لم تُحفظ بعد" : missing.length ? `ناقص: ${missing.map((k) => specLabels[k]).join("، ")}` : "مكتملة"}
          </span>
        </span>
        {!missing.length && state !== "dirty" && <Check aria-hidden size={20} className="shrink-0 text-bronze" />}
        <ChevronDown aria-hidden size={20} className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <form noValidate onSubmit={(e) => { e.preventDefault(); save(); }} className="flex flex-col gap-5 border-t border-line p-4">
          {bike.image && (
            <span className="relative block aspect-[4/3] overflow-hidden rounded-sm bg-sand">
              <Image src={bike.image} alt={bike.name} fill sizes="(min-width: 768px) 736px, 100vw" className="object-contain" />
            </span>
          )}
          <p className="text-sm text-ink-soft">رقم الدراجة: {bike.id}</p>
          {last && (
            <button type="button" onClick={() => update(Object.fromEntries(specKeys.map((k) => [k, last[k]])))} className="btn-line self-start">
              <Copy aria-hidden size={18} />انسخ مواصفات آخر دراجة حفظتها
            </button>
          )}
          <TextField label="اسم الدراجة" {...bind("name")} />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="ماركة الدراجة" options={brands} {...bind("brand")} />
            <TextField label="الموديل" {...bind("model")} />
          </div>
          <Choice label="الحالة" options={{ new: "جديد", used: "مستعمل" }} value={draft.condition} onChange={(condition) => update({ condition })} />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="السنة (اختيارية)" numeric {...bind("year")} />
            <TextField label="الممشى (كم)" numeric hint="0 للجديدة. اتركه فارغًا إذا لا تعرفه" {...bind("mileageKm")} />
          </div>
          <ColorPicker value={draft.colors} onChange={(colors) => update({ colors })} />
          <Picker label="قسم الدراجة" options={types} {...bind("type")} />
          <TextField label="سعة المحرك (سي سي)" numeric hint="مكتوبة مبدئيًا، تأكد منها" {...bind("engineCc")} />
          {specKeys.map((key) => <Picker key={key} label={specLabels[key]} options={specOptions[key]} {...bind(key)} />)}
          <TextField label="رابط فيديو (اختياري)" type="url" ltr placeholder="https://" {...bind("videoUrl")} />
          <TextField label="نبذة عن الدراجة (اختيارية)" rows={3} {...bind("about")} />
          <div>
            <p role="alert" className="mb-2 text-sm font-semibold text-danger empty:hidden">{errors.form ?? (Object.keys(errors).length ? "لم يتم الحفظ. راجع الخانة المعلّمة بالأحمر." : "")}</p>
            <p role="status" className="mb-2 text-sm font-semibold text-bronze empty:hidden">{state === "saved" ? "تم الحفظ، وظهرت في الموقع." : ""}</p>
            <button disabled={saving} className="btn-gold w-full disabled:opacity-60">{saving ? "جارٍ الحفظ…" : "حفظ"}</button>
          </div>
        </form>
      )}
    </section>
  );
}

/** خانة كتابة تحتها خيارات جاهزة. الضغط على الخيار المختار يفرّغها */
function Picker({ label, options, value, onChange, error }: { label: string; options: string[]; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <div>
      <TextField label={label} placeholder="اختر من تحت أو اكتب" value={value} onChange={onChange} error={error} />
      <div role="group" aria-label={`خيارات ${label}`} className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(value === o ? "" : o)} className="min-h-11 rounded-sm border border-line-strong px-3 text-sm font-medium aria-pressed:border-obsidian aria-pressed:bg-obsidian aria-pressed:text-white">{o}</button>
        ))}
      </div>
    </div>
  );
}
