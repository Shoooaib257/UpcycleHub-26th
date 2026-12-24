/** True when the visitor asked their system for less motion. */
export const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// One animation loop for the whole page. It sleeps when nothing is moving.
const moving = new Set<(dt: number) => boolean>();
let last = 0;
function tick(now: number) {
  const dt = Math.min((now - last) / 1000, 1 / 30);
  last = now;
  moving.forEach((step) => { if (!step(dt)) moving.delete(step); });
  if (moving.size) requestAnimationFrame(tick);
}

/** Calls `step` every frame for as long as it returns true. */
export function animate(step: (dt: number) => boolean) {
  if (!moving.size) { last = performance.now(); requestAnimationFrame(tick); }
  moving.add(step);
  return () => { moving.delete(step); };
}

export type Spring = { x: number; v: number };

/** Moves a spring towards `target`. Returns false once it has settled there. */
export function step(s: Spring, target: number, dt: number, stiffness: number, damping: number, rest = 0.001) {
  s.v += (stiffness * (target - s.x) - damping * s.v) * dt;
  s.x += s.v * dt;
  if (Math.abs(s.v) > rest * 10 || Math.abs(target - s.x) > rest) return true;
  s.x = target;
  s.v = 0;
  return false;
}
