"use client";

import { useActionState } from "react";
import { login } from "@/app/(admin)/admin/actions";

export function LoginForm({ setup }: { setup: boolean }) {
  const [error, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">{setup ? "أنشئ كلمة المرور" : "لوحة التحكم"}</h1>
        {setup && <p className="mt-1 text-sm leading-6 text-ink-soft">أول مرة تفتح اللوحة. اختر كلمة مرور من 8 خانات أو أكثر، واحفظها عندك.</p>}
      </div>
      <label className="text-sm font-medium">
        كلمة المرور
        <input type="password" name="password" required autoComplete={setup ? "new-password" : "current-password"} dir="ltr" className="field mt-1" />
      </label>
      {setup && (
        <label className="text-sm font-medium">
          اكتبها مرة ثانية
          <input type="password" name="confirm" required autoComplete="new-password" dir="ltr" className="field mt-1" />
        </label>
      )}
      <p role="alert" className="text-sm font-medium text-danger empty:hidden">{error}</p>
      <button disabled={pending} className="btn-gold disabled:opacity-60">{pending ? "لحظة…" : setup ? "حفظ ودخول" : "دخول"}</button>
    </form>
  );
}
