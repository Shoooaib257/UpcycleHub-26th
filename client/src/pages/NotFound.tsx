import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { PIECES, place, Plank, POSES } from "@/components/planks";
import { Button } from "@/components/ui/button";
import { useTitle } from "@/hooks/use-title";
import { animate, step, still, type Spring } from "@/lib/motion";

// Where the pieces came to rest.
const HEAP: [number, number, number][] = [
  [90, 300, 12], [160, 282, -38], [255, 296, 24], [318, 308, -8],
  [130, 318, -6], [235, 320, 9], [190, 272, 31], [275, 242, -52],
  [60, 322, 40], [205, 265, -15], [330, 270, 66], [110, 265, -70],
];

export default function NotFound() {
  useTitle("Page not found");
  const [built, setBuilt] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const nodes = useRef<(SVGGElement | null)[]>([]);
  const at = useRef(HEAP.map(([x, y, r]) => [{ x, v: 0 }, { x: y, v: 0 }, { x: r, v: 0 }] as [Spring, Spring, Spring]));
  const held = useRef<{ i: number; dx: number; dy: number } | null>(null);

  const draw = (i: number) => { const [x, y, r] = at.current[i]; nodes.current[i]?.setAttribute("transform", place(x.x, y.x, r.x)); };
  useEffect(() => at.current.forEach((_, i) => draw(i)), []);

  function toggle() {
    const to = built ? HEAP : POSES[0];
    setBuilt(!built);
    if (still()) {
      at.current.forEach((springs, i) => { springs.forEach((s, k) => { s.x = to[i][k]; }); draw(i); });
      return;
    }
    const started = performance.now();
    animate((dt) => {
      let busy = false;
      at.current.forEach((springs, i) => {
        if (performance.now() - started < i * 45) { busy = true; return; }
        springs.forEach((s, k) => { busy = step(s, to[i][k], dt, 90, 12, 0.02) || busy; });
        draw(i);
      });
      return busy;
    });
  }

  const point = (e: PointerEvent) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
  const drag = (e: PointerEvent) => {
    if (!held.current) return;
    const { i, dx, dy } = held.current, p = point(e);
    at.current[i][0].x = p.x + dx;
    at.current[i][1].x = p.y + dy;
    draw(i);
  };

  return (
    <div className="page flex flex-col items-center py-10 text-center">
      <h1 className="text-3xl">There is no page here</h1>
      <p className="mt-2 text-muted-foreground">It seems to have come apart. Drag the pieces about, or put them back together.</p>
      <svg ref={svg} viewBox="0 0 400 360" className="w-full max-w-md select-none" style={{ touchAction: "none" }} aria-hidden="true" onPointerMove={drag} onPointerUp={() => { held.current = null; }} onPointerCancel={() => { held.current = null; }}>
        {PIECES.map((_, i) => (
          <g key={i} ref={(el) => { nodes.current[i] = el; }} className="cursor-grab"
            onPointerDown={(e) => {
              const p = point(e);
              held.current = { i, dx: at.current[i][0].x - p.x, dy: at.current[i][1].x - p.y };
              svg.current!.setPointerCapture(e.pointerId);
            }}>
            <Plank i={i} />
          </g>
        ))}
      </svg>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <Button onClick={toggle}>{built ? "Knock it over" : "Rebuild it"}</Button>
        <Button asChild variant="outline"><Link to="/browse">Browse items</Link></Button>
      </div>
    </div>
  );
}
