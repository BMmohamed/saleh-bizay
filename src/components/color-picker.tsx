"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import type { Color } from "@/lib/bikes";

const palette: Color[] = [
  ["أسود", "#141414"], ["أبيض", "#F5F5F5"], ["رمادي", "#525252"], ["فضي", "#C0C0C0"], ["أحمر", "#991B1B"], ["أزرق", "#1D4ED8"],
  ["أخضر", "#166534"], ["أصفر", "#EAB308"], ["برتقالي", "#EA580C"], ["ذهبي", "#D4A13E"], ["برونزي", "#7A5234"],
].map(([name, hex]) => ({ name, hex }));

export function ColorPicker({ value, onChange }: { value: Color[]; onChange: (v: Color[]) => void }) {
  const [custom, setCustom] = useState({ name: "", hex: "#800020" });
  const colors = [...palette, ...value.filter((c) => !palette.some((p) => p.name === c.name))];
  return (
    <div role="group" aria-label="الألوان">
      <span className="mb-2 block text-sm font-medium">الألوان</span>
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => {
          const on = value.some((x) => x.name === c.name);
          return (
            <button key={c.name} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x.name !== c.name) : [...value, c])} className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-line px-3 text-sm font-medium aria-pressed:border-bronze aria-pressed:bg-gold/20">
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
          onClick={() => { const name = custom.name.trim(); onChange([...value.filter((c) => c.name !== name), { name, hex: custom.hex }]); setCustom({ ...custom, name: "" }); }}
          className="btn-line shrink-0 disabled:opacity-50"
        >
          أضف
        </button>
      </div>
    </div>
  );
}
