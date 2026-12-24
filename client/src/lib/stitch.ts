import { still } from "./motion";

const NS = "http://www.w3.org/2000/svg";

/** Sews a thread from an element to the saved-items heart in the header. */
export function stitch(from: Element) {
  const to = document.querySelector("[data-saved-target]");
  if (!to || still()) return;
  const centre = (el: Element) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const [x1, y1] = centre(from), [x2, y2] = centre(to);
  const d = `M ${x1} ${y1} C ${x1} ${y1 - 140}, ${x2 - 120} ${y2 + 90}, ${x2} ${y2}`;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("style", "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<mask id="sew"><path d="${d}" pathLength="1" fill="none" stroke="white" stroke-width="8" stroke-dasharray="1 1"/></mask>
    <path d="${d}" fill="none" stroke="#718d37" stroke-width="3" stroke-dasharray="8 7" stroke-linecap="round" mask="url(#sew)"/>`;
  document.body.append(svg);
  const draw = svg.querySelector("mask path")!.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 550, easing: "ease-in-out", fill: "both" });
  draw.onfinish = () => {
    to.animate([{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 300 });
    svg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" }).onfinish = () => svg.remove();
  };
}
