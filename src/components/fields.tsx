"use client";

import { type ReactNode, useEffect, useId } from "react";

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="panel p-4 md:p-5">
      <h2 className="text-lg font-bold">{title}</h2>
      {hint && <p className="mt-0.5 text-sm leading-6 text-ink-soft">{hint}</p>}
      <div className="mt-4 flex flex-col gap-4">{children}</div>
    </section>
  );
}

type TextProps = {
  label: string; value: string; onChange: (v: string) => void; error?: string; hint?: string; placeholder?: string;
  options?: string[]; numeric?: boolean; ltr?: boolean; rows?: number; type?: "text" | "tel" | "url";
};

export function TextField({ label, value, onChange, error, hint, placeholder, options, numeric, ltr, rows, type = "text" }: TextProps) {
  const id = useId();
  const shared = {
    id, value, placeholder, "aria-invalid": error ? true : undefined, "aria-describedby": error || hint ? `${id}-note` : undefined,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
  };
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      {rows ? (
        <textarea {...shared} rows={rows} className="field h-auto py-2 leading-7" />
      ) : (
        <input {...shared} type={type} inputMode={numeric ? "numeric" : undefined} list={options ? `${id}-list` : undefined} autoComplete="off" dir={ltr ? "ltr" : undefined} className="field" />
      )}
      {options && <datalist id={`${id}-list`}>{options.map((o) => <option key={o} value={o} />)}</datalist>}
      {(error || hint) && <p id={`${id}-note`} className={`mt-1 text-xs leading-5 ${error ? "font-semibold text-danger" : "text-ink-soft"}`}>{error || hint}</p>}
    </div>
  );
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs leading-5 text-ink-soft">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden className="relative h-7 w-12 shrink-0 rounded-full bg-card ring-1 ring-inset ring-line-strong transition-colors after:absolute after:right-1 after:top-1 after:size-5 after:rounded-full after:bg-line-strong after:transition-transform peer-checked:bg-bronze peer-checked:ring-bronze peer-checked:after:bg-white peer-checked:after:-translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold" />
    </label>
  );
}

export function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: Record<T, string>; value: T; onChange: (v: T) => void }) {
  const keys = Object.keys(options) as T[];
  return (
    <div role="group" aria-label={label}>
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <div className="grid overflow-hidden rounded-sm border border-line-strong" style={{ gridTemplateColumns: `repeat(${keys.length}, 1fr)` }}>
        {keys.map((k) => (
          <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className="min-h-11 border-l border-line text-sm font-medium last:border-l-0 hover:bg-sand aria-pressed:bg-obsidian aria-pressed:text-white">
            {options[k]}
          </button>
        ))}
      </div>
    </div>
  );
}

/** تنبيه المتصفح عند إغلاق الصفحة قبل الحفظ */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}
