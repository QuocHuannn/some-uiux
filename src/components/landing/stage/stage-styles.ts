/**
 * Motion for the homepage hero, playground and theme sections: transform / opacity only, and only under
 * prefers-reduced-motion: no-preference. Inlined by the hero (a <style> React hoists into the head) rather than a
 * stylesheet, so the first screen waits on no extra request.
 *  - su-hero-in: a piece of a demo appearing.
 *  - .su-rise: the hero's pill, buttons and install command settle in once, in order (--su-i), on the first paint.
 *  - .su-slide: the headline and lead only slide; they are painted from the first frame, so they count for LCP.
 *  - .su-hero-ripple: the hero's Dot Ripple canvas is hidden until the page is idle (.su-ripple-on), then fades in. Its
 *    ink is the accent: a touch deeper in light (it has to read over the lavender light), lifted toward the text in dark.
 *    A mask on its layer thins the dots to a sixth or so under the copy (body text keeps AA over a crest, with no panel
 *    behind it) and lets them run at full strength above, beside and around the scene, fading out at the bottom.
 *    Stacked (below 1024px) the copy is a band at the top; side by side it sits around the left column's centre, which
 *    is 328px left of the page centre (a quarter of the width below 1312px), with the headline above it.
 */
export const STAGE_CSS = `
@keyframes su-hero-in { from { opacity: 0; transform: translateY(6px); } }
@keyframes su-rise { from { opacity: 0; transform: translateY(18px); } }
@keyframes su-slide { from { transform: translateY(14px); } }
.su-hero-ripple { --su-hero-ink: color-mix(in oklab, var(--su-accent, #7c6cff) 84%, var(--foreground)); }
.dark .su-hero-ripple { --su-hero-ink: color-mix(in oklab, var(--su-accent, #7c6cff) 60%, var(--foreground)); }
.su-hero-ripple > [aria-hidden]:has(> canvas) {
  --su-fade: linear-gradient(to top, transparent, #000 30%);
  --su-thin: linear-gradient(to bottom, #000 16px, rgb(0 0 0 / 0.45) 70px, rgb(0 0 0 / 0.14) 115px, rgb(0 0 0 / 0.14) 540px, #000 660px);
  mask-image: var(--su-fade), var(--su-thin);
  mask-composite: intersect;
}
@media (min-width: 1024px) {
  .su-hero-ripple > [aria-hidden]:has(> canvas) {
    --su-cx: calc(50% - min(328px, 25%));
    --su-thin: radial-gradient(500px 330px at var(--su-cx) 330px, rgb(0 0 0 / 0.16) 66%, #000 100%);
    --su-head: radial-gradient(360px 170px at calc(var(--su-cx) - 110px) 165px, rgb(0 0 0 / 0.3) 50%, #000 100%);
    mask-image: var(--su-fade), var(--su-thin), var(--su-head);
  }
}
.su-hero-ripple > [aria-hidden] > canvas { opacity: 0; }
.su-hero-ripple.su-ripple-on > [aria-hidden] > canvas { opacity: 1; }
@media (prefers-reduced-motion: no-preference) {
  .su-rise, .su-slide { animation: su-rise 720ms var(--su-ease-out) both; animation-delay: calc(var(--su-i, 0) * 70ms); }
  .su-slide { animation-name: su-slide; }
  .su-hero-ripple > [aria-hidden] > canvas { transition: opacity 1400ms var(--su-ease-out); }
}
`;
