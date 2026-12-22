/**
 * The Motion band's ring, as plain CSS so it can hang on one media query: a wide, tall enough screen, motion allowed and
 * scripting on (the ring turns with the page's scroll, which needs JavaScript). Everywhere else (phones, reduced
 * motion, no JavaScript, a short window) these rules do not apply and the same list is the snap row its Tailwind
 * classes draw, so the band is never a block of empty scrolling. Unlayered, so inside the query it wins over those
 * utilities. MotionStage reads the same query (RING_QUERY) to decide when to drive the ring.
 *
 *  - .su-mo-run: the scroll runway: one screen for the stage, then RUN_PER_ITEM per step of the longest set (--su-mo-steps).
 *  - .su-mo-stage: sticks under the site header for the length of the runway.
 *  - .su-mo-ring: the tiles on a circle of radius --r (preserve-3d), turned by --turn (set by MotionStage each frame).
 *  - .su-mo-tile: one tile at --i; its faces blur and dim with --d, its distance in steps from the front tile.
 */
export const RING_QUERY = "(min-width: 1024px) and (min-height: 680px) and (prefers-reduced-motion: no-preference) and (scripting: enabled)";

/** The scroll one step of the ring takes. */
const RUN_PER_ITEM = "16svh";

export const MOTION_CSS = `
@media ${RING_QUERY} {
  .su-mo-run { height: calc(100svh + (var(--su-mo-steps) - 1) * ${RUN_PER_ITEM}); }
  .su-mo-stage { position: sticky; top: 4rem; height: calc(100svh - 4rem); display: flex; flex-direction: column; justify-content: center; gap: 1.25rem; padding-block: 1rem 1.5rem; }
  .su-mo-scene {
    --tw: clamp(320px, min(40vw, calc((100svh - 420px) * 1.6)), 600px);
    --r: calc(var(--tw) / 2 / tan(calc(180deg / var(--su-mo-n))) + 2.25rem);
    position: relative; flex: none; height: calc(var(--tw) * 0.625 + 2rem);
    perspective: 1800px; perspective-origin: 50% 25%;
  }
  .su-mo-ring {
    display: block; overflow: visible; padding: 0; margin: 0; scroll-snap-type: none;
    position: absolute; left: 50%; top: calc(1rem - var(--r) * 0.1045); width: var(--tw); aspect-ratio: 16 / 10; margin-left: calc(var(--tw) / -2);
    transform-style: preserve-3d;
    transform: translateZ(calc(var(--r) * -1)) rotateX(-6deg) rotateY(var(--turn, 0deg));
  }
  .su-mo-tile {
    position: absolute; inset: 0; width: auto; max-width: none; margin: 0; outline: none;
    transform-style: preserve-3d;
    transform: rotateY(calc(var(--i) * 360deg / var(--su-mo-n))) translateZ(var(--r));
  }
  .su-mo-face, .su-mo-back {
    position: absolute; inset: 0; backface-visibility: hidden;
    filter: blur(calc(var(--d, 0) * 1.6px)) brightness(calc(1 - var(--d, 0) * 0.16));
    transition: filter 520ms var(--su-ease-out), box-shadow 520ms var(--su-ease-out);
  }
  .su-mo-back { display: flex; transform: rotateY(180deg); }
  .su-mo-cap { display: none; }
  .su-mo-chip, .su-mo-info, .su-mo-hint { display: flex; }
  .su-mo-info { position: relative; z-index: 1; }
}
`;
