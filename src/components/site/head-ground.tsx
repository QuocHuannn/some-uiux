"use client";

import { useEffect, useState } from "react";
import type { Ground } from "./thing";

/**
 * Gives the header the colour of the thing the page opens with. A plain <style>, so it is right in the server's HTML and
 * gone with the page. `live`: the lighter ground of a stage with a running demo. `over`: a selector of the coloured part;
 * once the page has scrolled past it, the header is on paper like the rest.
 */
export function HeadGround({ ground: { l, d }, live = false, over }: { ground: Ground; live?: boolean; over?: string }) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = over ? document.querySelector(over) : null;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting), { rootMargin: "-64px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [over]);
  if (past) return null;
  // Numbers from content/grounds.json only, so there is nothing to escape.
  return <style>{`.site-head.site-g{--site-lh:${l[0]};--site-lv:${l[1]};--site-dh:${d[0]};--site-dv:${d[1]};${live ? "--site-gl:var(--site-live-gl);--site-gd:var(--site-live-gd);--site-gc:var(--site-live-gc);--site-cool:var(--site-live-cool);" : ""}--site-ground:var(--site-own)}`}</style>;
}
