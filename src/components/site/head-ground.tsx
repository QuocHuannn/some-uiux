import type { Ground } from "./thing";

/**
 * Gives the header the colour of the thing the page opens with. A plain <style>, so it is right in the server's HTML and
 * gone with the page. `live`: the lighter ground of a stage with a running demo.
 */
export function HeadGround({ ground: { l, d }, live = false }: { ground: Ground; live?: boolean }) {
  // Numbers from content/grounds.json only, so there is nothing to escape.
  return <style>{`.site-head.site-g{--site-lh:${l[0]};--site-lv:${l[1]};--site-dh:${d[0]};--site-dv:${d[1]};${live ? "--site-gl:var(--site-live-gl);--site-gd:var(--site-live-gd);--site-gc:var(--site-live-gc);--site-cool:var(--site-live-cool);" : ""}--site-ground:var(--site-own)}`}</style>;
}
