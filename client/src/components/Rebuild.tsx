import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { NAMES, PIECES, place, Plank, POSES } from "@/components/planks";
import { animate, step, still, type Spring } from "@/lib/motion";

const LEAVES: [x: number, y: number, angle: number, size: number, fill: string][] = [
  [120, 202, -38, 1, "#718d37"], [140, 202, -8, 1.25, "#566f28"], [165, 202, 24, 0.9, "#a3c39f"],
  [200, 202, -16, 1.45, "#718d37"], [215, 202, 18, 1.2, "#566f28"], [245, 202, -30, 0.85, "#a3c39f"],
  [262, 202, 6, 1.35, "#718d37"], [285, 202, 36, 1, "#566f28"], [150, 122, -62, 0.6, "#a3c39f"], [250, 108, 58, 0.6, "#718d37"],
];

const wrap = (n: number) => ((n % 4) + 4) % 4;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

type Props = {
  className?: string;
  /** Change object on its own every so many milliseconds. 0 leaves it where it is. */
  every?: number;
  /** Let people drag, tap and use the arrow keys. */
  interactive?: boolean;
  onShow?: (index: number) => void;
};

export default function Rebuild({ className, every = 3400, interactive = true, onShow }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const pieces = useRef<(SVGGElement | null)[]>([]);
  const leaves = useRef<(SVGGElement | null)[]>([]);
  // Everything that changes per frame lives here, outside React.
  const scene = useRef({
    t: { x: 0, v: 0 } as Spring, target: 0, shown: 0, dragging: false, visible: true,
    pointer: null as { x: number; y: number } | null,
    push: PIECES.map(() => [{ x: 0, v: 0 }, { x: 0, v: 0 }] as [Spring, Spring]),
    stop: null as null | (() => void),
  });
  const show = useRef(onShow);
  show.current = onShow;

  function draw() {
    const { t, push } = scene.current;
    const from = Math.floor(t.x), f = t.x - from;
    const a = POSES[wrap(from)], b = POSES[wrap(from + 1)];
    PIECES.forEach((_, i) => {
      // Each piece sets off a moment after the one before it.
      const u = clamp((f - i * 0.022) / 0.72);
      const e = u * u * (3 - 2 * u);
      const burst = Math.sin(Math.PI * u);
      const [x0, y0, r0] = a[i], [x1, y1, r1] = b[i];
      const turn = ((((r1 - r0 + 90) % 180) + 180) % 180) - 90;
      const x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e;
      const away = Math.atan2(y - 180, x - 200) + (i % 3 - 1) * 0.5;
      pieces.current[i]?.setAttribute("transform", place(
        x + Math.cos(away) * 58 * burst + push[i][0].x,
        y + Math.sin(away) * 58 * burst + push[i][1].x,
        r0 + turn * e + (i % 2 ? 85 : -85) * burst,
      ));
    });
    // Leaves grow only while it is a planter.
    const planter = wrap(from) === 3 ? clamp(1 - f * 4) : wrap(from + 1) === 3 ? clamp((f - 0.7) / 0.3) : 0;
    LEAVES.forEach(([x, y, angle, size], i) => {
      const grown = clamp(planter * 1.6 - i * 0.06);
      leaves.current[i]?.setAttribute("transform", `${place(x, y, angle)} scale(${(grown * size).toFixed(3)})`);
    });
    const index = wrap(Math.round(t.x));
    if (index !== scene.current.shown) {
      scene.current.shown = index;
      show.current?.(index);
      svg.current?.setAttribute("aria-valuenow", String(index));
      svg.current?.setAttribute("aria-valuetext", NAMES[index]);
    }
  }

  function wake() {
    scene.current.stop?.();
    scene.current.stop = animate((dt) => {
      const s = scene.current;
      let busy = s.dragging || step(s.t, s.target, dt, 26, 9.5);
      s.push.forEach(([px, py], i) => {
        let tx = 0, ty = 0;
        if (s.pointer) {
          const [x, y] = POSES[wrap(Math.round(s.t.x))][i];
          const dx = x - s.pointer.x, dy = y - s.pointer.y, d = Math.hypot(dx, dy) || 1;
          const force = Math.max(0, 1 - d / 90) * 16;
          tx = (dx / d) * force;
          ty = (dy / d) * force;
        }
        busy = step(px, tx, dt, 120, 11, 0.02) || busy;
        busy = step(py, ty, dt, 120, 11, 0.02) || busy;
      });
      draw();
      return busy;
    });
  }

  /** Moves to another object. With reduced motion it simply changes. */
  function go(to: number) {
    const s = scene.current;
    s.target = to;
    if (still()) { s.t.x = to; s.t.v = 0; draw(); } else wake();
  }

  useEffect(() => {
    draw();
    const watcher = new IntersectionObserver(([entry]) => { scene.current.visible = entry.isIntersecting; });
    watcher.observe(svg.current!);
    return () => { watcher.disconnect(); scene.current.stop?.(); };
  }, []);

  useEffect(() => {
    if (!every || still()) return;
    const timer = setInterval(() => {
      const s = scene.current;
      if (s.visible && !s.dragging && !document.hidden) go(Math.round(s.target) + 1);
    }, every);
    return () => clearInterval(timer);
  }, [every]);

  const drag = useRef<{ x: number; t: number; moved: boolean } | null>(null);
  const toSvg = (e: PointerEvent) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
  const events = interactive ? {
    role: "slider", tabIndex: 0, "aria-label": "Rebuild the pallet. Use the arrow keys or drag.",
    "aria-valuemin": 0, "aria-valuemax": 3, "aria-valuenow": 0, "aria-valuetext": NAMES[0],
    onKeyDown: (e: KeyboardEvent) => {
      const by = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
      if (!by) return;
      e.preventDefault();
      go(Math.round(scene.current.target) + by);
    },
    onPointerDown: (e: PointerEvent) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { x: e.clientX, t: scene.current.t.x, moved: false };
      scene.current.dragging = true;
    },
    onPointerMove: (e: PointerEvent) => {
      const s = scene.current;
      if (drag.current) {
        const dx = e.clientX - drag.current.x;
        if (Math.abs(dx) > 6) drag.current.moved = true;
        if (drag.current.moved) { s.t.x = s.target = drag.current.t + dx / 220; s.t.v = 0; }
      }
      if (!still()) s.pointer = e.pointerType === "mouse" ? toSvg(e) : null;
      if (still()) draw(); else wake();
    },
    onPointerUp: () => {
      if (!drag.current) return;
      const { moved } = drag.current;
      drag.current = null;
      scene.current.dragging = false;
      go(moved ? Math.round(scene.current.t.x) : Math.round(scene.current.target) + 1);
    },
    onPointerCancel: () => { drag.current = null; scene.current.dragging = false; go(Math.round(scene.current.t.x)); },
    onPointerLeave: () => { scene.current.pointer = null; if (!still()) wake(); },
  } : { "aria-hidden": true };

  return (
    <svg ref={svg} viewBox="0 0 400 360" className={className} style={interactive ? { touchAction: "pan-y" } : undefined} {...events}>
      <ellipse cx="200" cy="340" rx="160" ry="10" fill="#2c3519" opacity="0.08" />
      {PIECES.map((_, i) => <g key={i} ref={(el) => { pieces.current[i] = el; }}><Plank i={i} /></g>)}
      {LEAVES.map(([, , , , fill], i) => (
        <g key={i} ref={(el) => { leaves.current[i] = el; }} transform="scale(0)">
          <path d="M0 0 C -22 -18 -20 -52 0 -72 C 20 -52 22 -18 0 0 Z" fill={fill} />
          <path d="M0 -4 V -58" stroke="#2c3519" strokeWidth="1.2" opacity="0.3" />
        </g>
      ))}
    </svg>
  );
}
