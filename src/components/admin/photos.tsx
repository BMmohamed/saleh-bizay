"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, Star, X } from "lucide-react";
import { MAX_IMAGES } from "@/lib/bike-input";
import { shrinkImage } from "@/lib/shrink";

async function upload(file: File): Promise<string> {
  let blob: Blob;
  try {
    blob = await shrinkImage(file, 1920, 0.85);
  } catch {
    throw new Error("صيغة الصورة غير مدعومة في هذا المتصفح");
  }
  let response: Response;
  try {
    response = await fetch("/admin/upload", { method: "POST", body: blob, headers: { "Content-Type": "image/jpeg" } });
  } catch {
    throw new Error("انقطع الاتصال");
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.src) throw new Error(body.error ?? "تعذر رفع الصورة");
  return body.src;
}

type Props = { images: string[]; onChange: (update: (images: string[]) => string[]) => void; onBusy: (busy: boolean) => void; error?: string };

export function Photos({ images, onChange, onBusy, error }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [failed, setFailed] = useState<string[]>([]);

  async function add(files: File[]) {
    const room = MAX_IMAGES - images.length;
    const batch = files.slice(0, room);
    const problems = files.length > room ? [`الحد الأقصى ${MAX_IMAGES} صورة، والباقي لم يُضف`] : [];
    if (batch.length) {
      onBusy(true);
      for (const [i, file] of batch.entries()) {
        setProgress({ done: i, total: batch.length });
        try {
          const src = await upload(file);
          onChange((list) => [...list, src]);
        } catch (e) {
          problems.push(`${file.name}: ${(e as Error).message}`);
        }
      }
      setProgress(null);
      onBusy(false);
    }
    setFailed(problems);
  }

  const move = (from: number, to: number) =>
    onChange((list) => {
      const next = [...list];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
  const tool = "inline-flex size-11 items-center justify-center hover:text-bronze disabled:opacity-30";

  return (
    <div>
      <input ref={input} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; void add(files); }} />
      {images.length > 0 && (
        <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((src, i) => (
            <li key={src} className="overflow-hidden rounded-sm border border-line">
              <div className="relative aspect-[4/3] bg-sand">
                <Image src={src} alt={`صورة ${i + 1}`} fill sizes="(min-width:640px) 270px, 45vw" className="object-cover" />
                {i === 0 && <span className="absolute right-2 top-2 rounded-sm bg-gold px-2 py-1 text-xs font-medium text-obsidian">الرئيسية</span>}
              </div>
              <div className="flex justify-between">
                <button type="button" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`قدّم الصورة ${i + 1}`} className={tool}><ArrowRight aria-hidden size={18} /></button>
                <button type="button" disabled={i === images.length - 1} onClick={() => move(i, i + 1)} aria-label={`أخّر الصورة ${i + 1}`} className={tool}><ArrowLeft aria-hidden size={18} /></button>
                <button type="button" disabled={i === 0} onClick={() => move(i, 0)} aria-label={`اجعل الصورة ${i + 1} الرئيسية`} className={tool}><Star aria-hidden size={18} /></button>
                <button type="button" onClick={() => onChange((list) => list.filter((x) => x !== src))} aria-label={`إزالة الصورة ${i + 1}`} className={`${tool} hover:text-danger`}><X aria-hidden size={18} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <button type="button" disabled={progress !== null || images.length >= MAX_IMAGES} onClick={() => input.current?.click()} className="btn min-h-14 w-full border border-dashed border-line-strong bg-paper hover:border-bronze hover:text-bronze disabled:opacity-60">
        <Camera aria-hidden size={20} />
        {progress ? `جارٍ رفع الصورة ${progress.done + 1} من ${progress.total}…` : images.length ? "إضافة صور" : "صوّر أو اختر صورًا"}
      </button>
      <div role="alert" className="text-sm font-medium text-danger">
        {error && <p className="mt-2">{error}</p>}
        {failed.map((f) => <p key={f} className="mt-2">{f}</p>)}
      </div>
    </div>
  );
}
