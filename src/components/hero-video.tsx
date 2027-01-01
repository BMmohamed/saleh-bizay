"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

/** الصورة تظهر أولًا، والفيديو يُحمّل بعدها فوقها. لا يُحمّل لمن يوقف الحركة أو يوفّر البيانات */
export function HeroVideo({ wide, tall }: { wide: string; tall: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  function start(video: HTMLVideoElement) {
    video.muted = true; // بدونها يمنع المتصفح التشغيل التلقائي
    if (!video.src) video.src = matchMedia("(min-width: 1024px)").matches ? wide : tall;
    video.play().catch(() => {});
  }

  useEffect(() => {
    const video = ref.current;
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!video) return;
    if (!saveData && !matchMedia("(prefers-reduced-motion: reduce)").matches) start(video);
    // تدوير الجهاز أو تغيير حجم النافذة يبدّل بين نسختي الجوال والكمبيوتر
    const size = matchMedia("(min-width: 1024px)");
    const swap = () => {
      if (!video.src) return;
      const paused = video.paused;
      video.src = size.matches ? wide : tall;
      if (!paused) video.play().catch(() => {});
    };
    size.addEventListener("change", swap);
    return () => size.removeEventListener("change", swap);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wide, tall]);

  return (
    <>
      <video
        ref={ref}
        aria-hidden
        tabIndex={-1}
        muted
        loop
        playsInline
        preload="none"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="hero-media"
      />
      <button
        type="button"
        onClick={() => {
          const video = ref.current;
          if (!video) return;
          if (video.paused) start(video);
          else video.pause();
        }}
        aria-label={playing ? "إيقاف الفيديو" : "تشغيل الفيديو"}
        className="absolute left-2 top-2 z-10 inline-flex size-11 items-center justify-center rounded-full text-white/70 hover:text-white lg:bottom-4 lg:left-4 lg:top-auto"
      >
        <span className="inline-flex size-8 items-center justify-center rounded-full bg-white/10">
          {playing ? <Pause aria-hidden size={14} /> : <Play aria-hidden size={14} />}
        </span>
      </button>
    </>
  );
}
