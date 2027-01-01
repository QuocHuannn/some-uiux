"use client";

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Tool } from "@/components/site/take-head";
import { clickThrough } from "@/lib/click-through";
import type { ExampleBox } from "@/lib/example-boxes";

/** The tallest a demo stands before it is cut, px (item.css has the same number). */
const TALL = 1000;

/** How a demo is shown: all of it can be changed from its tools. */
export interface DemoView {
  /** At a phone's width. */
  phone: boolean;
  /** In the theme the page does not have: it then brings its own background. */
  look: "light" | "dark" | null;
  /** A whole page keeps the wheel once it is pressed: before that it would hold the reader's scrolling. */
  awake: boolean;
  /** Counts the fresh starts. */
  run: number;
}
const START: DemoView = { phone: false, look: null, awake: false, run: 0 };

export function useDemoView() {
  const [view, setView] = useState(START);
  return {
    view,
    /** Changes the view; whatever changes the page in the frame starts it over. */
    change: (to: Partial<Omit<DemoView, "run">>) => setView((v) => ({ ...v, ...to, run: "phone" in to || "look" in to ? v.run + 1 : v.run })),
    restart: () => setView((v) => ({ ...v, awake: false, run: v.run + 1 })),
    reset: () => setView((v) => ({ ...START, phone: v.phone, run: v.run + 1 })),
  };
}
type DemoControl = ReturnType<typeof useDemoView>;

/** What can be done with a demo, in words. `children`: what a page adds to the row. */
export function DemoTools({ title, href, site, demo: { view, change, restart }, children }: { title: string; /** The demo alone, for a new tab. */ href: string; site?: boolean; demo: DemoControl; children?: ReactNode }) {
  return (
    <div className="ip-tools" role="group" aria-label={`Tools for ${title}`}>
      {/* A mouse needs no button: its first press counts. A finger says so first, or it could not scroll past. */}
      {site && <Tool icon="pointer" label="Scroll inside" hint="The wheel moves the demo, not this page" on={view.awake} onClick={() => change({ awake: !view.awake })} className="hidden! pointer-coarse:inline-flex!" />}
      <Tool icon="phone" label="Phone width" on={view.phone} onClick={() => change({ phone: !view.phone })} className="max-[719px]:hidden!" />
      <Tool icon="sun" label="Other theme" hint="Light or dark, for this demo only" on={view.look !== null} onClick={() => change({ look: view.look ? null : document.documentElement.classList.contains("dark") ? "light" : "dark" })} />
      <Tool icon="again" label="Restart" onClick={restart} />
      <Tool icon="out" label="Full page" hint="The demo alone, in a new tab" href={href} />
      {children}
    </div>
  );
}

/** Which of the widths of item.css a demo is taller than TALL at, for the "Show all" under it. */
const tallAt = (box: ExampleBox) => box.heights.map((h, i) => (h > TALL ? `w${i}` : "")).join(" ").trim() || undefined;

/**
 * A demo at its real size, as wide as the page, on its ground. It runs in a frame: it cannot take the page's focus, lay its
 * dialog over the site or mix its styles with it, and a phone's width is a real one. Its room is stored per width
 * (content/example-boxes.json), so nothing moves when it starts; one that grows gets more. Taller than TALL it is cut above
 * its own controls, with "Show all" below it. `box` is left out for a whole page (a template): that fills a window.
 */
export function Demo({ slug, n, title, box: stored, bare, stage, view, wait, onReady, onAwake, poster }: {
  slug: string;
  n: number;
  title: string;
  box?: ExampleBox;
  /** Without the controls the example brings, for a page that has the same ones itself. */
  bare?: boolean;
  /** In a place of its own: behind or beside a sample hero, or in a sample page (/preview …&stage=). */
  stage?: string;
  view: DemoView;
  /** Not yet: the page is still loading. Otherwise the browser loads it when it comes near. */
  wait?: boolean;
  /** It has loaded and had a moment to draw itself. */
  onReady?: () => void;
  onAwake?: () => void;
  /** Stands in its place until then. */
  poster?: ReactNode;
}) {
  const site = !stored;
  // The first two heights are a phone's, and so is the first strip.
  const box: ExampleBox | undefined = stored && bare ? { ...stored, heights: stored.heights.map((h, i) => h - stored.strips[i < 2 ? 0 : 1]), strips: [0, 0] } : stored;
  const frame = useRef<HTMLIFrameElement>(null);
  const settle = useRef(0);
  const [grown, setGrown] = useState(0);
  const [all, setAll] = useState(false);
  const key = `${n}-${view.phone}-${view.look}-${view.run}`;
  const [shown, setShown] = useState(key);
  if (shown !== key) {
    setShown(key);
    setGrown(0);
    setAll(false);
  }
  const onHeight = useEffectEvent((e: MessageEvent) => {
    if (!site && e.origin === location.origin && e.source === frame.current?.contentWindow && e.data?.type === "su-frame-height" && typeof e.data.height === "number") setGrown((old) => Math.max(old, Math.ceil(e.data.height)));
  });
  useEffect(() => {
    const on = (e: MessageEvent) => onHeight(e);
    window.addEventListener("message", on);
    return () => {
      window.removeEventListener("message", on);
      window.clearTimeout(settle.current);
    };
  }, []);

  // Without ?theme= the frame takes the visitor's theme before its first paint, and follows it.
  const query = [stage ? `stage=${stage}` : site || bare ? "" : "controls=1&fit=1", view.look ? `theme=${view.look}` : stage || site ? "" : "ground=clear"].filter(Boolean).join("&");
  const vars = box && { ...Object.fromEntries(box.heights.map((h, i) => [`--h${i}`, h])), "--s0": box.strips[0], "--s1": box.strips[1], "--grown": grown };
  return (
    <div className="ip-demo" data-tall={box && (grown > TALL ? "now" : view.phone ? (box.heights[1] > TALL ? "now" : undefined) : tallAt(box))} data-all={all ? "" : undefined} data-own={view.look || stage || site ? "" : undefined} style={vars as CSSProperties}>
      <div className={site ? "ip-window" : "ip-box"} data-phone={view.phone ? "" : undefined}>
        {!wait && (
          <iframe
            key={key}
            ref={frame}
            src={`/preview/${slug}/${n}${query && `?${query}`}`}
            title={`${title}, running`}
            loading={onReady ? undefined : "lazy"}
            tabIndex={site && !view.awake ? -1 : undefined}
            onLoad={(e) => {
              const inside = e.currentTarget.contentWindow;
              // Before the press ends, so that what it opens finds the room. Not for its own controls: they stand at the foot.
              const make = (event: Event) => {
                if (!box?.opened || (event.target as Element | null)?.closest?.("[data-controls]") || (event instanceof inside!.window.KeyboardEvent && event.key === "Tab")) return;
                flushSync(() => setGrown((old) => Math.max(old, box.opened!)));
              };
              for (const type of ["pointerdown", "keydown"]) inside?.addEventListener(type, make, { capture: true, passive: true });
              window.clearTimeout(settle.current);
              if (onReady) settle.current = window.setTimeout(onReady, 350);
            }}
          />
        )}
        {poster}
        {site && !view.awake && (
          <button
            type="button"
            className="ip-wake"
            aria-label={`Use ${title} here`}
            onClick={(e) => {
              onAwake?.();
              frame.current?.focus({ preventScroll: true });
              // `detail` 0: pressed with the keyboard, which has no place.
              if (!e.detail || !frame.current) return;
              const r = frame.current.getBoundingClientRect();
              clickThrough(frame.current, e.clientX - r.left, e.clientY - r.top);
            }}
          />
        )}
      </div>
      {!site && !all && (
        <div className="ip-all">
          <button type="button" className="site-btn" onClick={() => setAll(true)}>
            Show all of it
          </button>
        </div>
      )}
    </div>
  );
}
