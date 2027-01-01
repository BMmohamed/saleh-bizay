"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="wrap flex flex-1 flex-col items-start justify-center gap-4 py-20">
      <h1 className="text-[28px] font-bold md:text-[40px]">تعذّر فتح الصفحة</h1>
      <p className="text-ink-soft">صار خلل مؤقت في الاتصال. انتظر لحظات ثم حاول مرة أخرى.</p>
      <button type="button" onClick={() => retry()} className="btn-gold">حاول مرة أخرى</button>
    </div>
  );
}
