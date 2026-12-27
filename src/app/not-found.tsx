import { Shell } from "@/components/shell";
import Link from "next/link";

export default function NotFound() {
  return (
    <Shell>
      <div className="wrap flex flex-col items-start gap-4 py-20 md:py-32">
        <h1 className="text-[28px] font-bold md:text-[40px]">هذه الصفحة غير موجودة</h1>
        <p className="text-ink-soft">قد تكون الدراجة أُزيلت من العرض بعد بيعها.</p>
        <Link href="/bikes" className="btn-gold">تصفح الدراجات</Link>
      </div>
    </Shell>
  );
}
