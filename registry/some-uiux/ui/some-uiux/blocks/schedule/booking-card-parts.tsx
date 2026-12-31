/** @registry part-of="booking-card" */
/** What both layouts of the booking card share: the glyphs, and the flight of the chosen time. */
import { EASE, MOTION } from "@/lib/some-uiux/motion-utils";

const S = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const Glyph = {
  clock: <svg {...S}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>,
  globe: <svg {...S}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" /></svg>,
  repeat: <svg {...S}><path d="M17 2l3 3-3 3M4 11V9a4 4 0 014-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 01-4 4H4" /></svg>,
  cal: <svg {...S}><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" /></svg>,
  where: <svg {...S}><path d="M4 7h11v10H4zM15 10l5-3v10l-5-3" /></svg>,
  back: <svg {...S}><path d="M15 6l-6 6 6 6" /></svg>,
  down: <svg {...S}><path d="M6 9.5l6 6 6-6" /></svg>,
  check: <svg {...S} strokeWidth={2}><path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="su-m-stroke" /></svg>,
};

/** Where the words of slot `at` stand, without the padding. Found by its place: Safari does not focus a button on click. */
export function slotBox(root: Element | null, at: number): DOMRect | undefined {
  const el = root?.querySelectorAll('[role="option"]')[at];
  if (!el) return undefined;
  const range = document.createRange();
  range.selectNodeContents(el);
  return range.getBoundingClientRect?.();
}

/**
 * Moves `el` from `was` to where it stands now. The two are the same words, so they line up on the side they start from.
 * On its way it is a small lifted slip of the card, so it covers what it passes instead of running through its words.
 */
export function startAt(el: Element, was: DOMRect): Animation | null {
  const to = el.getBoundingClientRect();
  const x = getComputedStyle(el).direction === "rtl" ? was.right - to.right : was.left - to.left;
  const y = was.top + was.height / 2 - to.top - to.height / 2;
  if (Math.abs(x) < 1 && Math.abs(y) < 1) return null;
  const slip = (shadow: number) => ({ backgroundColor: "var(--card)", boxShadow: `0 0 0 6px var(--card), 0 0 0 7px color-mix(in srgb, var(--foreground) ${shadow}%, transparent), 0 6px 16px 6px rgb(0 0 0 / ${shadow / 100})`, borderRadius: "4px" });
  const run = el.animate([{ transform: `translate(${x}px, ${y}px)`, ...slip(10) }, { transform: "none", ...slip(0) }], { duration: MOTION.glide, easing: EASE.glide });
  run.finished?.catch(() => {});
  return run;
}
