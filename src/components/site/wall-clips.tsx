"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { thumbUrl } from "@/lib/thumbs";

/** How many clips run at once on a page. */
const MOST = 5;
const running = new Set<Element>();

/**
 * Plays the clips of the tiles inside it (`[data-clip]`) over their pictures while at least 60% of a tile is in view. The
 * clip was recorded on the tile's ground, so it has no edge. Nothing is fetched before the page is idle, with reduced
 * motion or with data saving on; paused off screen and in a hidden tab. One observer for the whole wall, not one a tile.
 */
export function WallClips({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = box.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!root || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const seen = new Map<Element, number>();
    const theme = () => (document.documentElement.classList.contains("dark") ? "dark" : "light");
    const stop = (tile: Element, drop = false) => {
      running.delete(tile);
      const v = tile.querySelector("video");
      v?.pause();
      if (drop) v?.remove();
    };
    const play = (tile: HTMLElement) => {
      running.add(tile);
      let v = tile.querySelector("video");
      if (!v) {
        v = document.createElement("video");
        Object.assign(v, { muted: true, loop: true, playsInline: true, disablePictureInPicture: true, tabIndex: -1 });
        v.setAttribute("aria-hidden", "true");
        v.style.opacity = "0";
        v.addEventListener("playing", (e) => ((e.currentTarget as HTMLElement).style.opacity = "1"));
        const base = `${tile.dataset.slug}/${tile.dataset.clip}-${theme()}`;
        // The mp4 first: WebKit takes the webm, then never plays it and reports no error.
        for (const type of ["mp4", "webm"]) {
          const s = document.createElement("source");
          s.src = thumbUrl(`${base}.${type}`);
          s.type = `video/${type}`;
          v.append(s);
        }
        // The last source failing means neither format played: the picture stays, and the place is free.
        v.lastElementChild!.addEventListener("error", () => stop(tile, true));
        tile.querySelector(".site-pic")?.append(v);
      }
      void v.play().catch(() => stop(tile));
    };
    const update = () => {
      const on = !still.matches && !document.hidden;
      for (const tile of running) if (root.contains(tile) && (!on || (seen.get(tile) ?? 0) < 0.6)) stop(tile, !on || !seen.get(tile));
      if (on) for (const [tile, ratio] of seen) if (ratio >= 0.6 && running.size < MOST && !running.has(tile)) play(tile as HTMLElement);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          seen.set(e.target, e.isIntersecting ? e.intersectionRatio : 0);
          if (!e.isIntersecting) stop(e.target, true);
        }
        update();
      },
      { threshold: [0, 0.6] },
    );
    const watch = () => {
      const now = new Set(root.querySelectorAll("[data-clip]"));
      for (const tile of seen.keys())
        if (!now.has(tile)) {
          io.unobserve(tile);
          seen.delete(tile);
          running.delete(tile);
        }
      for (const tile of now) if (!seen.has(tile)) io.observe(tile);
    };
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(watch, { timeout: 2000 });
    // Tiles change with a filter; the clip of the other theme goes when the theme changes.
    const tiles = new MutationObserver(watch);
    tiles.observe(root, { childList: true, subtree: true });
    const themes = new MutationObserver(() => {
      for (const tile of [...running]) if (root.contains(tile)) stop(tile, true);
      for (const v of root.querySelectorAll("video")) v.remove();
      update();
    });
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", update);
    still.addEventListener("change", update);
    return () => {
      cancel(id);
      io.disconnect();
      tiles.disconnect();
      themes.disconnect();
      document.removeEventListener("visibilitychange", update);
      still.removeEventListener("change", update);
      for (const tile of [...running]) if (root.contains(tile)) running.delete(tile);
    };
  }, []);
  return <div ref={box}>{children}</div>;
}
