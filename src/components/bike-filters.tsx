"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useId, useRef, useState, useTransition } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import type { Facets } from "@/lib/db";
import { engines, sorts } from "@/lib/filters";

const tabs = [
  { href: "/bikes", label: "الكل" },
  { href: "/bikes/new", label: "جديدة" },
  { href: "/bikes/used", label: "مستعملة" },
  { href: "/bikes/featured", label: "المميزة" },
];
const panelKeys = ["brand", "engine", "priceMin", "priceMax", "yearMin", "yearMax", "available"];
const field = "field";

function readForm(form: HTMLFormElement) {
  const next = new URLSearchParams();
  for (const [k, v] of new FormData(form)) {
    const text = String(v).trim();
    if (text && !(k === "sort" && text === "newest")) next.set(k, text);
  }
  return next;
}

function fillForm(form: HTMLFormElement, params: URLSearchParams) {
  for (const el of form.elements) {
    if (el instanceof HTMLSelectElement) {
      el.value = params.get(el.name) ?? "";
      if (el.selectedIndex < 0) el.selectedIndex = 0;
    } else if (el instanceof HTMLInputElement) {
      const value = params.get(el.name) ?? "";
      if (el.type === "radio" || el.type === "checkbox") el.checked = el.value === value;
      else el.value = value;
    }
  }
}

/** قيمة من الرابط غير موجودة في هذا القسم تبقى ظاهرة حتى يعرف الزائر سبب النتيجة */
const withCurrent = (list: string[], value: string) => (value && !list.includes(value) ? [...list, value] : list);

export function BikeFilters({ facets, children }: { facets: Facets; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const panelId = useId();
  const query = params.toString();

  // Next يحتفظ بالصفحات السابقة مخفية، فنطابق الحقول مع الرابط عند الرجوع إليها
  useEffect(() => {
    const wanted = new URLSearchParams(query);
    if (form.current && timer.current === undefined && readForm(form.current).toString() !== query) fillForm(form.current, wanted);
  }, [query]);
  useEffect(() => () => {
    clearTimeout(timer.current);
    timer.current = undefined;
  }, []);

  const active = panelKeys.filter((k) => params.get(k)).length;
  const value = (key: string) => params.get(key) ?? "";
  // بدون أسعار لا فائدة من فلتر السعر وترتيبه، إلا إذا كانا في الرابط فيبقيان حتى يعرف الزائر سبب النتيجة
  const showPrice = facets.hasPrices || Boolean(value("priceMin") || value("priceMax") || value("sort").startsWith("price-"));

  function apply(delay = 0) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = undefined;
      if (!form.current) return;
      const next = readForm(form.current);
      startTransition(() => router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false }));
    }, delay);
  }

  function clear() {
    if (form.current) fillForm(form.current, new URLSearchParams());
    apply();
  }

  return (
    <>
      <nav aria-label="أقسام الدراجات" className="no-scrollbar -mx-4 flex gap-6 overflow-x-auto border-b border-line px-4 md:mx-0 md:px-0">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={query ? `${t.href}?${query}` : t.href}
            aria-current={t.href === pathname ? "page" : undefined}
            className="inline-flex min-h-12 shrink-0 items-center border-b-2 border-transparent text-sm font-medium text-ink-soft hover:text-bronze aria-[current=page]:border-gold aria-[current=page]:text-ink md:text-base"
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <form
        ref={form}
        role="search"
        aria-label="البحث في الدراجات"
        className="flex flex-col gap-3 py-5"
        onSubmit={(e) => { e.preventDefault(); apply(); }}
        onChange={(e) => {
          const el = e.target as HTMLElement;
          apply(el instanceof HTMLInputElement && el.type === "text" ? 400 : 0);
        }}
      >
        <div className="grid grid-cols-2 gap-2 md:flex md:gap-3">
          <label className="relative col-span-2 md:flex-1">
            <span className="sr-only">ابحث بالاسم أو الماركة أو الموديل</span>
            <Search aria-hidden size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft" />
            <input type="text" enterKeyHint="search" name="q" defaultValue={value("q")} placeholder="ابحث بالاسم أو الماركة أو الموديل" autoComplete="off" className={`${field} pr-10 placeholder:text-ink-soft`} />
          </label>
          <button type="button" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)} className="btn-line lg:hidden">
            <SlidersHorizontal aria-hidden size={18} />
            الفلاتر{active > 0 && ` (${active})`}
          </button>
          <label className="md:w-52">
            <span className="sr-only">الترتيب</span>
            <select name="sort" defaultValue={value("sort") || "newest"} className={field}>
              {Object.entries(sorts).filter(([k]) => showPrice || !k.startsWith("price-")).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>

        <div id={panelId} className={`panel grid-cols-2 gap-3 p-4 md:grid-cols-4 lg:grid lg:items-end ${showPrice ? "lg:grid-cols-[1fr_1.2fr_1.7fr_1.4fr_auto]" : "lg:grid-cols-[1fr_1.2fr_1.4fr_auto]"} ${open ? "grid" : "hidden"}`}>
          <Labeled label="الماركة">
            <select name="brand" defaultValue={value("brand")} className={field}>
              <option value="">كل الماركات</option>
              {withCurrent(facets.brands, value("brand")).map((b) => <option key={b}>{b}</option>)}
            </select>
          </Labeled>
          <Labeled label="سعة المحرك">
            <select name="engine" defaultValue={value("engine")} className={field}>
              <option value="">الكل</option>
              {Object.entries(engines).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Labeled>
          {showPrice && (
            <fieldset className="col-span-2 lg:col-span-1">
              <legend className="mb-1 text-xs font-medium text-ink-soft">السعر (ل.س)</legend>
              <div className="flex gap-2">
                <input type="text" inputMode="numeric" name="priceMin" defaultValue={value("priceMin")} aria-label="أقل سعر" placeholder="من" className={field} />
                <input type="text" inputMode="numeric" name="priceMax" defaultValue={value("priceMax")} aria-label="أعلى سعر" placeholder="إلى" className={field} />
              </div>
            </fieldset>
          )}
          <fieldset className="col-span-2 lg:col-span-1">
            <legend className="mb-1 text-xs font-medium text-ink-soft">السنة</legend>
            <div className="flex gap-2">
              {[["yearMin", "من", "من سنة"], ["yearMax", "إلى", "إلى سنة"]].map(([name, short, label]) => (
                <select key={name} name={name} defaultValue={value(name)} aria-label={label} className={field}>
                  <option value="">{short}</option>
                  {withCurrent(facets.years.map(String), value(name)).map((y) => <option key={y}>{y}</option>)}
                </select>
              ))}
            </div>
          </fieldset>
          <label className="col-span-2 flex min-h-11 items-center gap-2 text-sm font-medium lg:col-span-1">
            <input type="checkbox" name="available" value="1" defaultChecked={value("available") === "1"} className="size-5 accent-bronze" />
            المتاحة فقط
          </label>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div role="group" aria-label="نوع الدراجة" className="no-scrollbar relative -mr-4 flex min-w-0 gap-2 overflow-x-auto py-1 pl-1 pr-4 md:-mr-1 md:pr-1">
            {["", ...withCurrent(facets.types, value("type"))].map((t) => (
              <label
                key={t}
                className="relative inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-sm border border-line bg-card px-4 text-sm font-medium transition-colors hover:border-bronze has-checked:border-gold has-checked:bg-gold has-checked:text-obsidian has-focus-visible:outline-2 has-focus-visible:outline-bronze"
              >
                <input type="radio" name="type" value={t} defaultChecked={value("type") === t} className="sr-only" />
                {t || "كل الأنواع"}
              </label>
            ))}
          </div>
          {query && (
            <button type="button" onClick={clear} className="min-h-11 shrink-0 text-sm font-medium text-bronze underline underline-offset-4">
              مسح الكل
            </button>
          )}
        </div>
      </form>

      <div aria-busy={pending} className={`transition-opacity ${pending ? "opacity-50" : ""}`}>{children}</div>
    </>
  );
}

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="min-w-0">
      <span className="mb-1 block text-xs font-medium text-ink-soft">{label}</span>
      {children}
    </label>
  );
}
