import { useEffect, useRef, type ReactNode } from "react";
import { animate, step, still, type Spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

// Every tag on the page feels the same scroll.
const hanging = new Set<(push: number) => void>();
let lastY = 0;
function scrolled() {
  const push = Math.max(-60, Math.min(60, window.scrollY - lastY));
  lastY = window.scrollY;
  hanging.forEach((nudge) => nudge(push * 1.6));
}

/** A paper tag on a string. It swings like a pendulum when the page scrolls or a pointer brushes it. */
export default function Tag({ children, className, drop = false, big = false }: { children: ReactNode; className?: string; drop?: boolean; big?: boolean }) {
  const el = useRef<HTMLSpanElement>(null);
  const nudge = useRef<(push: number) => void>(() => {});

  useEffect(() => {
    if (still()) return;
    const angle: Spring = { x: 0, v: 0 };
    let stop: (() => void) | undefined;
    nudge.current = (push) => {
      angle.v = Math.max(-220, Math.min(220, angle.v + push));
      stop?.();
      stop = animate((dt) => {
        const busy = step(angle, 0, dt, 42, 2.6, 0.05);
        if (el.current) el.current.style.transform = `rotate(${angle.x.toFixed(2)}deg)`;
        return busy;
      });
    };
    if (!hanging.size) { lastY = window.scrollY; addEventListener("scroll", scrolled, { passive: true }); }
    hanging.add(nudge.current);
    const mine = nudge.current;
    nudge.current(drop ? 220 : 30);
    return () => {
      stop?.();
      hanging.delete(mine);
      if (!hanging.size) removeEventListener("scroll", scrolled);
    };
  }, []);

  return (
    <span
      ref={el}
      onPointerEnter={(e) => nudge.current(e.movementX < 0 ? 90 : -90)}
      className={cn("relative z-10 inline-block max-w-full pt-4", className)}
      style={{ transformOrigin: "15px 0" }}
    >
      <span className="absolute left-[15px] top-0 h-7 w-px bg-[#7a6a45]" aria-hidden="true" />
      <span className={cn("tag shadow-sm", big && "py-3 pl-9 pr-5 text-lg")}>{children}</span>
    </span>
  );
}
