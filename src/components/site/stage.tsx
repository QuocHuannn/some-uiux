"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, ViewTransition, type CSSProperties, type ReactNode } from "react";
import { NextLink } from "@/components/docs/next-link";
import { cn } from "@/lib/utils";
import { useSiteTheme } from "./client-hooks";
import { HeadGround } from "./head-ground";
import { Icon } from "./icons";
import { StageExample } from "./stage-example";
import { groundVars, nameVars, type NameFit, type Thing } from "./thing";
import { groundName, transitionName } from "./thing-link";
import { ThingPic } from "./thing-pic";

export interface StageProps {
  thing: Thing;
  /** nameFit(title) of src/lib/grounds.ts. */
  name: NameFit;
  /** stageBox(slug): the room the first example takes, so nothing moves when it starts. */
  box: { height: number; phoneHeight: number; picture: [number, number, number, number, number] };
  /**
   * exampleBoxes(slug): per example its height at 720px and at 358px, controls included, and how much of each its controls
   * take. With it an example shows its controls and its room is there before it runs; without it the height is measured.
   */
  heights?: Record<number, readonly [number, number, number, number]>;
  /** The examples that can be put on stage, by number and title; the first is on it at the start. */
  examples: { n: number; title: string }[];
  /** Where it is: Library, its category. */
  crumbs: { label: string; href: string }[];
  prev?: { slug: string; title: string } | null;
  next?: { slug: string; title: string } | null;
  /** Its place in the category: [22, 62]. */
  place?: [number, number];
  /** One or two sentences on what it is. */
  what: ReactNode;
  /** Beside the demo: the TakeIt card and the page's own actions. They can read which example is on stage (StageExample). */
  children: ReactNode;
  /** "site": a whole page on stage, in a window as wide as the page, which takes the pointer once it is asked to. */
  kind?: "thing" | "site";
}

/** How long a demo gets to draw itself after it has loaded, before it takes the picture's place, ms. */
const SETTLE = 350;

/**
 * The first screen of an item: the live demo on its own ground, its name on one line, its examples, and how to take it.
 * The picture stands there from the server's HTML at the demo's exact place and size (CSS only), the demo starts once the
 * page is idle and takes over. The demo runs in a frame with a clear page (/preview …&ground=clear) and keeps its own
 * theme. A page has one Stage, first in <main>; it also gives the header its colour.
 */
export function Stage({ thing, name, box, heights, examples, crumbs, prev, next, place, what, children, kind = "thing" }: StageProps) {
  const router = useRouter();
  const theme = useSiteTheme();
  const site = kind === "site";
  const first = examples[0]?.n ?? thing.n;
  const [n, setN] = useState(first);
  const [phone, setPhone] = useState(false);
  const [run, setRun] = useState(0);
  const [ready, setReady] = useState(false);
  const [woken, setWoken] = useState(false);
  const [started, setStarted] = useState(false);
  /** The height another example, or the phone's width, turned out to need; null while the stored one holds. */
  const [height, setHeight] = useState<number | null>(null);
  /** What the demo grew to past its first height. The page makes room once the visitor has used it; the scale stays. */
  const [grown, setGrown] = useState(0);
  /** What the demo and its controls take uncut, as the frame says. */
  const [natural, setNatural] = useState(0);
  const [used, setUsed] = useState(false);
  /** Taller than the window: cut with a fade and a button, until the visitor asks for all of it. */
  const [cut, setCut] = useState(false);
  const [all, setAll] = useState(false);
  const boxed = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const settle = useRef(0);
  const measuring = useRef(false);

  // Once the page is idle: the demo is a page of its own and must not compete with this one.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => setStarted(true), { timeout: 1200 });
    return () => cancel(id);
  }, []);

  const onMessage = useEffectEvent((e: MessageEvent) => {
    if (site || e.origin !== location.origin || e.source !== frame.current?.contentWindow || e.data?.type !== "su-frame-height" || typeof e.data.height !== "number") return;
    const h = Math.ceil(e.data.height);
    setNatural(h);
    if (measuring.current) setHeight((old) => Math.max(ready ? 0 : (old ?? 0), h));
    else setGrown((old) => Math.max(old, h));
  });
  useEffect(() => {
    const on = (e: MessageEvent) => onMessage(e);
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);
  useEffect(() => () => window.clearTimeout(settle.current), []);
  useEffect(() => {
    const [outer, inner] = [boxed.current, frame.current];
    if (!outer || !inner) return;
    const ro = new ResizeObserver(() => setCut((natural * inner.getBoundingClientRect().width) / inner.offsetWidth > outer.clientHeight + 24));
    ro.observe(outer);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [started, n, theme, run, natural]);

  /** Starts the demo over, perhaps another example or width: its own height is asked again unless it is stored. */
  const restart = (to: { n?: number; phone?: boolean }) => {
    window.clearTimeout(settle.current);
    const example = to.n ?? n;
    const narrow = to.phone ?? phone;
    measuring.current = !heights?.[example] && (example !== first || narrow);
    setN(example);
    setPhone(narrow);
    setReady(false);
    setGrown(0);
    setNatural(0);
    setUsed(false);
    setAll(false);
    setHeight(measuring.current ? 120 : null);
    setRun((r) => r + 1);
  };

  const go = useEffectEvent((to: { slug: string } | null | undefined) => to && router.push(`/docs/${to.slug}`));
  // ← and → walk from thing to thing while nothing else has the focus, and a swipe on the stage does (the demo keeps its own touches).
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented || (document.activeElement !== document.body && document.activeElement?.id !== "main")) return;
      if (e.key === "ArrowLeft") go(prev);
      if (e.key === "ArrowRight") go(next);
    };
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, [prev, next]);
  const touch = useRef<[number, number] | null>(null);

  const src = `/preview/${thing.slug}/${n}?theme=${theme}${site ? "" : `&ground=clear${heights?.[n] ? "&controls=1&fit=1" : ""}`}`;
  const measured = height !== null && height > 120;
  const [wide, narrow, wideStrip, narrowStrip] = heights?.[n] ?? [box.height, box.phoneHeight, 0, 0];
  const vars = {
    "--site-sh": height ?? (phone ? narrow : wide),
    "--site-sh-phone": height ?? narrow,
    // The demo stands in the middle of the room its controls leave; its picture has to be in the same place.
    "--site-oy": Math.max(0, (wide - wideStrip - box.height) / 2),
    "--site-oy-phone": Math.max(0, (narrow - narrowStrip - box.phoneHeight) / 2),
    "--site-grown": grown,
    "--site-st": phone ? narrowStrip : wideStrip,
    "--site-st-phone": narrowStrip,
    "--site-px": box.picture[0],
    "--site-py": box.picture[1],
    "--site-pw": box.picture[2],
    "--site-pd": box.picture[4],
    ...(phone ? { "--site-sw": 390 } : {}),
  } as CSSProperties;
  // While another example is measured the box keeps its last room, so the page does not jump twice.
  const [room, setRoom] = useState(vars);
  if ((height === null || measured) && (room as Record<string, unknown>)["--site-sh"] !== (vars as Record<string, unknown>)["--site-sh"]) setRoom(vars);
  const held = height !== null && !measured;

  const taking = <StageExample value={n}>{children}</StageExample>;
  const poster = (
    <ViewTransition name={transitionName(thing.slug)} share="site-thing" default="none">
      <span className="site-poster site-pic" style={n === first && !phone ? undefined : { visibility: "hidden" }}>
        <ThingPic thing={thing} sizes={site ? "100vw" : "(min-width: 1020px) 60vw, 100vw"} first />
      </span>
    </ViewTransition>
  );
  const demo = started && (
    <iframe
      key={`${n}-${theme}-${run}`}
      ref={frame}
      src={src}
      title={`${thing.title}, running`}
      tabIndex={site && !woken ? -1 : 0}
      style={held ? { height: 120 } : undefined}
      onLoad={(e) => {
        const inside = e.currentTarget.contentWindow;
        for (const type of ["pointerdown", "keydown"] as const) inside?.addEventListener(type, () => setUsed(true), { once: true, passive: true });
        window.clearTimeout(settle.current);
        settle.current = window.setTimeout(() => setReady(true), SETTLE);
      }}
    />
  );
  const scenes = examples.length > 1 && (
    <div className="site-scenes" role="group" aria-label="Examples">
      {examples.map((x) => (
        <button key={x.n} type="button" aria-pressed={x.n === n} onClick={() => x.n !== n && restart({ n: x.n })}>
          {x.title}
        </button>
      ))}
    </div>
  );
  const tools = (
    <>
      <button type="button" className="site-ib max-[719px]:hidden!" aria-pressed={phone} aria-label="Phone width" title="Phone width" onClick={() => restart({ phone: !phone })}>
        <Icon name="phone" />
      </button>
      <button type="button" className="site-ib" aria-label="Start the demo again" title="Start again" onClick={() => restart({})}>
        <Icon name="again" />
      </button>
      <a href={`/preview/${thing.slug}/${n}`} target="_blank" rel="noopener" className="site-ib" aria-label="Open the demo in a new tab" title="Open in a new tab">
        <Icon name="out" />
      </a>
    </>
  );
  const crumb = (
    <nav aria-label="Where this is" className="site-crumb">
      {crumbs.map((c, i) => (
        // A phone has room for the last one only.
        <span key={c.href} className={cn("contents", i < crumbs.length - 1 && "max-[719px]:hidden")}>
          {i > 0 && (
            <span aria-hidden="true" className="max-[719px]:hidden">
              /
            </span>
          )}
          <NextLink href={c.href}>{c.label}</NextLink>
        </span>
      ))}
      <span className="ml-1 flex items-center max-[719px]:ml-auto">
        {prev && (
          <NextLink href={`/docs/${prev.slug}`} className="site-ib" aria-label={`Previous: ${prev.title}`} title={prev.title}>
            <Icon name="left" />
          </NextLink>
        )}
        {place && (
          <span className="whitespace-nowrap max-[359px]:hidden">
            {place[0]} of {place[1]}
          </span>
        )}
        {next && (
          <NextLink href={`/docs/${next.slug}`} className="site-ib" aria-label={`Next: ${next.title}`} title={next.title}>
            <Icon name="right" />
          </NextLink>
        )}
      </span>
      {!site && (
        <>
          <span data-gap="" className="max-[719px]:hidden" />
          {tools}
        </>
      )}
    </nav>
  );
  const title = (
    <div className="site-fit">
      <h1 className="site-name" style={nameVars(name)}>
        {thing.title}
      </h1>
    </div>
  );

  return (
    <section
      aria-label={thing.title}
      className={cn("site-stage site-g", !site && "site-live")}
      style={groundVars(thing.ground)}
      onTouchStart={(e) => (touch.current = e.target instanceof Element && e.target.closest(".site-scenes, .site-take") ? null : [e.touches[0].clientX, e.touches[0].clientY])}
      onTouchEnd={(e) => {
        if (!touch.current) return;
        const [x, y] = [e.changedTouches[0].clientX - touch.current[0], e.changedTouches[0].clientY - touch.current[1]];
        if (Math.abs(x) < 70 || Math.abs(x) < 2.5 * Math.abs(y)) return;
        const to = x < 0 ? next : prev;
        if (to) router.push(`/docs/${to.slug}`);
      }}
    >
      <HeadGround ground={thing.ground} live={!site} />
      <ViewTransition name={groundName(thing.slug)} share="site-ground" default="none">
        <span aria-hidden="true" className="site-under" />
      </ViewTransition>
      {site ? (
        <div className="site-whole">
          <div>
            {crumb}
            {title}
            <p className="site-what mt-2 max-[719px]:hidden">{what}</p>
          </div>
          <div className="site-wing">{taking}</div>
          <div className="site-tools">
            {scenes || <span className="flex-1" />}
            <span className="flex flex-none">{tools}</span>
          </div>
          <div className="site-window site-g" style={groundVars(thing.ground)} data-live={ready ? "" : undefined} data-phone={phone ? "" : undefined}>
            {demo}
            {poster}
            {!woken && (
              <button
                type="button"
                className="site-wake"
                onClick={() => {
                  setWoken(true);
                  frame.current?.focus();
                }}
              >
                <span>
                  <Icon name="pointer" />
                  Use it here
                </span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="site-show">
          {crumb}
          <div className="site-scene">
            <div ref={boxed} className="site-box" style={held ? room : vars} data-fit={heights?.[n] ? "" : undefined} data-live={ready ? "" : undefined} data-used={used ? "" : undefined} data-all={all ? "" : undefined} data-cut={cut && !all && !held ? "" : undefined}>
              {demo}
              {poster}
              {cut && !all && !held && (
                <button
                  type="button"
                  className="site-btn site-all"
                  onClick={() => {
                    setAll(true);
                    frame.current?.focus({ preventScroll: true });
                  }}
                >
                  Show all
                </button>
              )}
            </div>
          </div>
          {title}
          <div className="site-wing">
            <p className="site-what">{what}</p>
            {scenes}
            {taking}
          </div>
        </div>
      )}
    </section>
  );
}
