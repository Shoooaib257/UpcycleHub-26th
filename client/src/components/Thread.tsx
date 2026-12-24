import { useEffect, useRef, type ReactNode } from "react";
import { still } from "@/lib/motion";

/** A stitched line that sews itself behind its children as they scroll into view. */
export default function Thread({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!;
    if (still()) { el.style.setProperty("--sewn", "1"); return; }
    const sew = () => {
      const { top, height } = el.getBoundingClientRect();
      const done = (window.innerHeight * 0.9 - top) / (height + window.innerHeight * 0.15);
      el.style.setProperty("--sewn", String(Math.min(1, Math.max(0, done))));
    };
    sew();
    addEventListener("scroll", sew, { passive: true });
    addEventListener("resize", sew);
    return () => { removeEventListener("scroll", sew); removeEventListener("resize", sew); };
  }, []);

  const line = (d: string, box: string, className: string, clip: string) => (
    <svg className={className} viewBox={box} preserveAspectRatio="none" style={{ clipPath: clip }} aria-hidden="true">
      <path d={d} fill="none" stroke="var(--olive)" strokeWidth="3" strokeDasharray="10 9" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
  return (
    <div ref={box} className="relative">
      {line("M0 60 C 90 -10 190 130 300 55 S 500 -10 600 70 S 820 120 900 40", "0 0 900 120", "absolute -inset-x-4 top-6 hidden h-32 w-[calc(100%+2rem)] md:block", "inset(-10px calc((1 - var(--sewn, 0)) * 100%) -10px 0)")}
      {line("M40 0 C -10 150 100 250 40 400 S -10 650 50 800", "0 0 100 800", "absolute inset-y-0 left-2 h-full w-24 md:hidden", "inset(0 -10px calc((1 - var(--sewn, 0)) * 100%) -10px)")}
      <div className="relative">{children}</div>
    </div>
  );
}
