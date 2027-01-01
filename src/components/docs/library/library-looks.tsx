"use client";

import { useEffect, useRef, type RefObject } from "react";
import { applyTheme, findPreset, THEME_PRESETS } from "@/components/ui/some-uiux/theme-customizer/theme-presets";
import { useSiteTheme } from "@/components/site/client-hooks";
import { thumbUrl } from "@/lib/thumbs";
import type { LibraryData } from "./library-types";

/* A theme for the wall: its previews run live in the theme's colours. Loaded when somebody asks for a theme. */

/** The themes to choose from, in light or dark as the site is. One Tab stop; arrows choose. */
export function LooksRow({ look, onChange }: { look: string; onChange: (look: string) => void }) {
  const theme = useSiteTheme();
  const options = [
    { id: "", name: "Their own colours" },
    { id: "compare", name: "Light beside dark" },
    ...THEME_PRESETS.slice(1),
  ];
  const at = Math.max(0, options.findIndex((o) => o.id === look));
  const row = useRef<HTMLDivElement>(null);
  // The chosen one is in sight, without moving the page.
  useEffect(() => {
    const strip = row.current?.parentElement;
    const chip = row.current?.children[at] as HTMLElement | undefined;
    if (!strip || !chip) return;
    const [s, c] = [strip.getBoundingClientRect(), chip.getBoundingClientRect()];
    if (c.left < s.left + 8 || c.right > s.right - 8) strip.scrollLeft += c.left - s.left - (s.width - c.width) / 2;
  }, [at]);
  return (
    <div
      ref={row}
      role="radiogroup"
      aria-label="Theme of the previews"
      onKeyDown={(e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        const to = e.key === "Home" ? 0 : e.key === "End" ? options.length - 1 : step && (at + step + options.length) % options.length;
        if (to === undefined) return;
        e.preventDefault();
        onChange(options[to].id);
        e.currentTarget.querySelectorAll("button")[to].focus();
      }}
    >
      {options.map((o, i) => {
        const colours = "light" in o ? o[theme] : undefined;
        return (
          <button key={o.id} type="button" role="radio" aria-checked={i === at} tabIndex={i === at ? 0 : -1} className="lib-chip" onClick={() => onChange(o.id)}>
            {colours && (
              <span aria-hidden="true" className="lib-swatch" style={{ background: colours.background }}>
                <span style={{ background: colours.primary }} />
                <span style={{ background: colours["chart-2"] ?? colours.accent }} />
              </span>
            )}
            {o.name}
          </button>
        );
      })}
    </div>
  );
}

/** How many previews run at once, and how many of them may be loading: each is a page of its own. */
const LOADING = 3;
const most = () => (window.matchMedia("(min-width: 720px)").matches ? 12 : 4);

/** Draws the look over the wall's tiles: nothing of its own in React, so tiles that come and go cost one observer. */
export function LookLayer({ root, look, theme, data }: { root: RefObject<HTMLElement | null>; look: string; theme: "light" | "dark"; data: LibraryData | null }) {
  useEffect(() => {
    const el = root.current;
    if (!el || !data) return;
    return look === "compare" ? beside(el, theme) : repaint(el, look, theme, data);
  }, [root, look, theme, data]);
  return null;
}

/** Calls back with the tiles near the screen, in page order, whenever they change. */
function watchTiles(root: HTMLElement, margin: string, onChange: (near: HTMLElement[]) => void): () => void {
  const near = new Set<Element>();
  const seen = new Set<Element>();
  const tell = () => onChange([...root.querySelectorAll<HTMLElement>(".site-tile")].filter((t) => near.has(t)));
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting) near.add(e.target);
        else near.delete(e.target);
      tell();
    },
    { rootMargin: margin },
  );
  const find = () => {
    for (const t of root.querySelectorAll(".site-tile"))
      if (!seen.has(t)) {
        seen.add(t);
        io.observe(t);
      }
    let gone = false;
    for (const t of seen)
      if (!root.contains(t)) {
        io.unobserve(t);
        seen.delete(t);
        gone = near.delete(t) || gone;
      }
    if (gone) tell();
  };
  find();
  const mo = new MutationObserver(find);
  mo.observe(root, { childList: true, subtree: true });
  return () => {
    io.disconnect();
    mo.disconnect();
  };
}

/** The previews near the screen run live in a preset's colours; the picture stays until its preview has drawn itself. */
function repaint(root: HTMLElement, look: string, theme: "light" | "dark", data: LibraryData): () => void {
  const preset = findPreset(THEME_PRESETS, look);
  const colours = preset[theme];
  const paint = { "--lib-ground": colours.background, "--lib-ink": colours.foreground, "--lib-soft": colours["muted-foreground"] };
  for (const [name, value] of Object.entries(paint)) root.style.setProperty(name, value);
  const things = new Map(data.things.map((t) => [t.slug, t]));
  const live = new Map<HTMLElement, { frame: HTMLIFrameElement; loading: boolean }>();
  let near: HTMLElement[] = [];
  let timer = 0;
  let over = false;
  const stop = (tile: HTMLElement) => {
    live.get(tile)?.frame.remove();
    live.delete(tile);
  };
  const start = (tile: HTMLElement) => {
    const t = things.get(tile.dataset.slug!);
    const pic = tile.querySelector<HTMLElement>(".site-pic");
    if (!t || !pic) return;
    const [x, y, w, h] = t.box ?? [0, 0, 720, 450];
    const frame = document.createElement("iframe");
    frame.src = `/preview/${t.slug}/${t.n}?theme=${theme}`;
    frame.title = `${t.title}, live`;
    frame.tabIndex = -1;
    frame.inert = true;
    frame.setAttribute("aria-hidden", "true");
    Object.assign(frame.style, { width: `${Math.max(720, w)}px`, height: `${y + h}px`, transform: `scale(${pic.clientWidth / w}) translate(${-x}px, ${-y}px)` });
    const mine = { frame, loading: true };
    live.set(tile, mine);
    frame.onload = () => {
      const page = frame.contentDocument?.documentElement;
      if (page) applyTheme(page, preset, { preset: preset.id, mode: theme, radius: preset.radius, scale: 1 });
      window.setTimeout(() => {
        frame.dataset.on = "";
        mine.loading = false;
        update();
      }, 300);
    };
    pic.append(frame);
  };
  const update = () => {
    // A preview that was still loading when the theme was put away must not start the next one.
    if (over) return;
    for (const tile of live.keys()) if (!near.includes(tile)) stop(tile);
    let loading = [...live.values()].filter((l) => l.loading).length;
    for (const tile of near) {
      if (live.size >= most() || loading >= LOADING) break;
      if (live.has(tile)) continue;
      start(tile);
      loading++;
    }
  };
  // A tile passed in a fast scroll starts nothing.
  const end = watchTiles(root, "60px 0px", (tiles) => {
    near = tiles;
    window.clearTimeout(timer);
    timer = window.setTimeout(update, 160);
  });
  const resize = () => {
    for (const tile of live.keys()) stop(tile);
    window.clearTimeout(timer);
    timer = window.setTimeout(update, 200);
  };
  window.addEventListener("resize", resize);
  return () => {
    over = true;
    window.removeEventListener("resize", resize);
    window.clearTimeout(timer);
    end();
    for (const tile of live.keys()) stop(tile);
    for (const name of Object.keys(paint)) root.style.removeProperty(name);
  };
}

/** Every picture in both themes: light on the left, dark on the right, cut where the pointer is. */
function beside(root: HTMLElement, theme: "light" | "dark"): () => void {
  const other = theme === "dark" ? "light" : "dark";
  const end = watchTiles(root, "600px 0px", (tiles) => {
    for (const tile of tiles) {
      const pic = tile.querySelector<HTMLElement>(".site-pic");
      if (!pic || pic.querySelector(".lib-other")) continue;
      // Its picture shows example n; the slug and n are in the one that is there.
      const src = pic.querySelector("img")?.getAttribute("src")?.match(/\/thumbs\/(.+?)-(?:light|dark)/)?.[1];
      if (!src) continue;
      const img = document.createElement("img");
      Object.assign(img, { src: thumbUrl(`${src}-${other}-sm.webp`), alt: "", className: "lib-other" });
      img.dataset.theme = other;
      const line = document.createElement("span");
      line.className = "lib-cut";
      pic.append(img, line);
    }
  });
  const follow = (e: PointerEvent) => {
    const pic = (e.target as HTMLElement).closest?.(".site-tile")?.querySelector<HTMLElement>(".site-pic");
    if (!pic || e.pointerType === "touch") return;
    const r = pic.getBoundingClientRect();
    pic.style.setProperty("--cut", `${Math.min(96, Math.max(4, ((e.clientX - r.left) / r.width) * 100))}%`);
  };
  const back = (e: PointerEvent) => {
    const tile = (e.target as HTMLElement).closest?.(".site-tile");
    if (tile && !tile.contains(e.relatedTarget as Node | null)) tile.querySelector<HTMLElement>(".site-pic")?.style.removeProperty("--cut");
  };
  root.addEventListener("pointermove", follow);
  root.addEventListener("pointerout", back);
  return () => {
    end();
    root.removeEventListener("pointermove", follow);
    root.removeEventListener("pointerout", back);
    for (const x of root.querySelectorAll(".lib-other, .lib-cut")) x.remove();
  };
}
