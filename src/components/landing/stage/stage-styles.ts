/**
 * Motion for the homepage hero, playground and theme sections: transform / opacity only, and only under
 * prefers-reduced-motion: no-preference. Inlined by the hero (a <style> React hoists into the head) rather than a
 * stylesheet, so the first screen waits on no extra request.
 *  - su-hero-in: a piece of a demo appearing.
 *  - .su-hero-word: the headline's phrases in one cell; the old one is mostly gone before the next is legible.
 *  - .su-hero-build: a new page landing in the window strip by strip (--k); the old page stays under it, so the window is
 *    never empty. .su-hero-line: what was asked wipes in, then what it added.
 *  - .su-rise: the hero's chips and prompt settle in once, in order (--su-i), on the first paint.
 *  - .su-slide: the headline and lead only slide; they are painted from the first frame, so they count for LCP.
 *  - .su-hero-ripple: the hero's Dot Ripple canvas is hidden until the page is idle (.su-ripple-on), then fades in. Its
 *    ink is the accent: a touch deeper in light (it has to read over the lavender light), lifted toward the text in dark.
 *    A mask on its layer thins the dots to a sixth or so under the copy (body text keeps AA over a crest, with no panel
 *    behind it) and lets them run at full strength above, beside and around the scene, fading out at the bottom.
 *    Stacked (below 1024px) the copy is a band at the top; side by side it is the left half.
 */
export const STAGE_CSS = `
@keyframes su-hero-in { from { opacity: 0; transform: translateY(6px); } }
@keyframes su-rise { from { opacity: 0; transform: translateY(18px); } }
@keyframes su-slide { from { transform: translateY(14px); } }
.su-hero-ripple { --su-hero-ink: color-mix(in oklab, var(--su-accent, #7c6cff) 84%, var(--foreground)); }
.dark .su-hero-ripple { --su-hero-ink: color-mix(in oklab, var(--su-accent, #7c6cff) 60%, var(--foreground)); }
.su-hero-ripple > [aria-hidden]:has(> canvas) {
  --su-fade: linear-gradient(to top, transparent, #000 30%);
  --su-thin: linear-gradient(to bottom, rgb(0 0 0 / 0.14) 260px, #000 420px);
  mask-image: var(--su-fade), var(--su-thin);
  mask-composite: intersect;
}
@media (min-width: 1024px) {
  .su-hero-ripple > [aria-hidden]:has(> canvas) {
    --su-thin: linear-gradient(to right, rgb(0 0 0 / 0.1) 38%, #000 58%);
  }
}
.su-hero-word { opacity: 0; }
.su-hero-word[data-place="in"] { opacity: 1; }
.su-hero-ripple > [aria-hidden] > canvas { opacity: 0; }
.su-hero-ripple.su-ripple-on > [aria-hidden] > canvas { opacity: 1; }
@keyframes su-strip { from { opacity: 0; transform: translateY(-9%); } 18% { opacity: 1; } }
@keyframes su-ask { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
@media (prefers-reduced-motion: no-preference) {
  .su-hero-word { transform: translateY(.5em); }
  .su-hero-word[data-place="in"] { transform: none; transition: transform 520ms var(--su-ease-out) 160ms, opacity 360ms var(--su-ease-out) 180ms; }
  .su-hero-word[data-place="out"] { transform: translateY(-.5em); transition: transform 360ms var(--su-ease-out), opacity 200ms var(--su-ease-out); }
  .su-hero-build > .su-hero-strip { animation: su-strip 560ms var(--su-ease-out) both; animation-delay: calc(420ms + var(--k) * 120ms); }
  .su-hero-line:not([data-still]) > .su-hero-ask { animation: su-ask 480ms steps(18) both; }
  .su-hero-line:not([data-still]) > .su-hero-done { animation: su-hero-in 360ms var(--su-ease-out) 1300ms both; }
  .su-rise, .su-slide { animation: su-rise 720ms var(--su-ease-out) both; animation-delay: calc(var(--su-i, 0) * 70ms); }
  .su-slide { animation-name: su-slide; }
  .su-hero-ripple > [aria-hidden] > canvas { transition: opacity 1400ms var(--su-ease-out); }
}
`;
