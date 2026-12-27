"use client";

import Image from "next/image";
import { type ReactNode, useState } from "react";

export function Gallery({ images, name, badge, dimmed }: { images: string[]; name: string; badge: ReactNode; dimmed: boolean }) {
  const [i, setI] = useState(0);
  return (
    <div className="flex flex-col gap-2 md:gap-3">
      <div className="relative -mx-4 aspect-[4/3] overflow-hidden bg-obsidian md:mx-0 md:rounded-sm">
        <Image
          key={images[i]}
          src={images[i]}
          alt={`${name}، صورة ${i + 1} من ${images.length}`}
          fill
          preload={i === 0}
          sizes="(min-width:1024px) 740px, 100vw"
          className={`object-cover ${dimmed ? "opacity-60 grayscale" : ""}`}
        />
        {badge}
      </div>
      {images.length > 1 && (
        <div role="group" aria-label="صور الدراجة" className="grid grid-cols-4 gap-2 md:gap-3">
          {images.map((src, n) => (
            <button
              key={src}
              type="button"
              onClick={() => setI(n)}
              aria-label={`عرض الصورة ${n + 1}`}
              aria-pressed={n === i}
              className="relative aspect-[4/3] overflow-hidden rounded-sm border border-line bg-obsidian opacity-75 transition-opacity hover:opacity-100 aria-pressed:border-2 aria-pressed:border-gold aria-pressed:opacity-100"
            >
              <Image src={src} alt="" fill sizes="(min-width:1024px) 180px, 25vw" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
