import { flushSync } from "react-dom";
import { still } from "./motion";

type Start = (update: () => void | Promise<void>) => unknown;
const starter = () => (still() ? undefined : (document as { startViewTransition?: Start }).startViewTransition?.bind(document));

/** The listing whose photo is travelling between a card and its page. */
export let flying = 0;

/** Applies a state change, letting elements that share a view-transition-name glide to their new place. */
export function glide(update: () => void) {
  const start = starter();
  if (start) start(() => flushSync(update));
  else update();
}

/** Opens a listing with its photo growing out of the card. */
export function flyTo(id: number, photo: HTMLElement | null, go: () => void) {
  const start = starter();
  if (!start || !photo) return go();
  flying = id;
  // Two elements may never share a name, so take it off the last card first.
  document.querySelectorAll<HTMLElement>("[data-photo]").forEach((el) => { el.style.viewTransitionName = ""; });
  photo.style.viewTransitionName = "photo";
  start(() => { flushSync(go); photo.style.viewTransitionName = ""; });
}

/** Goes back one page with the photo shrinking into its card. */
export function flyBack(go: () => void) {
  const start = starter();
  if (!start) return go();
  start(() => new Promise<void>((done) => {
    // Frames are paused during a transition, so wait with a timer.
    addEventListener("popstate", () => setTimeout(done, 60), { once: true });
    go();
  }));
}
