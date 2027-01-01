/** اللوجو في الغلاف: يدخل من اليمين مرة واحدة كدراجة تفرمل، ثم تمر عليه لمعة خفيفة */
export function HeroLogo({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`hero-logo pointer-events-none relative ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand.svg" alt="" draggable={false} width={621} height={267} className="block h-auto w-full" />
      <span className="hero-logo-shine" />
      <span className="hero-logo-trail" style={{ top: "40%" }} />
      <span className="hero-logo-trail" style={{ top: "49%" }} />
      <span className="hero-logo-trail" style={{ top: "58%" }} />
    </div>
  );
}
