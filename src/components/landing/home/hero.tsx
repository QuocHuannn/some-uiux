"use client";

import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { NextLink } from "@/components/docs/next-link";
import { HeadGround } from "@/components/site/head-ground";
import { Icon } from "@/components/site/icons";
import { groundVars } from "@/components/site/thing";
import { ThingPic } from "@/components/site/thing-pic";
import { SITE_URL } from "@/lib/site";
import type { HomeSite } from "../data";
import { centreInRow } from "../row-scroll";
import { HandOver } from "./hand-over";
import { useMachine } from "./use-machine";

/** How long a page gets to draw itself after it has loaded, before it takes the picture's place, ms. */
const DRAW_MS = 450;

/** "landing pages, restaurants and clinics": what the headline says to a screen reader, once and for all of them. */
const list = (words: string[]) => `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;

/**
 * The first screen is one machine: name a kind of site, and the headline, the live site, the prompt and the colour of it
 * all follow (use-machine.ts). On a phone it stacks as headline, kinds, site, prompt, so all four are on the first screen.
 * The first site's picture is in the server's HTML; the real page takes its place once this one is idle.
 */
export function Hero({ sites, skills, templates, lead }: { sites: HomeSite[]; skills: number; templates: number; lead: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const m = useMachine(sites, root);
  const site = sites[m.at];
  const frame = useRef<HTMLIFrameElement>(null);
  const waker = useRef<HTMLButtonElement>(null);
  const settle = useRef(0);
  useEffect(() => () => window.clearTimeout(settle.current), []);

  // The header has the colour of what it lies on: the stage's here, paper further down.
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting), { rootMargin: "-64px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Asked for, the page gets the focus; Escape, which a page in a frame hands up, gives it back to the button.
  const back = useRef(false);
  const { woken } = m;
  useEffect(() => {
    if (woken) frame.current?.focus();
    else if (back.current) waker.current?.focus();
    back.current = false;
  }, [woken]);
  const onMessage = useEffectEvent((e: MessageEvent) => {
    if (!m.woken || e.origin !== location.origin || e.source !== frame.current?.contentWindow || e.data?.type !== "su-frame-key") return;
    back.current = true;
    m.sleep();
  });
  useEffect(() => {
    const on = (e: MessageEvent) => onMessage(e);
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);

  // Some of these pages put the focus in a field of their own as they start, and `inert` does not stop that: until the
  // visitor asks for the page, the focus goes straight back to where it was.
  const last = useRef<HTMLElement | null>(null);
  const giveBack = useEffectEvent(() => {
    const now = document.activeElement;
    // Firefox names the body, not the frame, when the focus is in an inert one.
    if (m.woken || (now !== frame.current && now !== document.body)) return;
    const to = last.current;
    frame.current?.blur();
    window.focus();
    const again = () => document.activeElement === document.body && to?.isConnected && to.focus({ preventScroll: true });
    again();
    // Firefox takes the window back a moment later, and with it the focus off the button.
    window.setTimeout(again, 60);
  });
  useEffect(() => {
    const note = (e: FocusEvent) => {
      if (e.target instanceof HTMLElement && e.target !== frame.current && e.target !== document.body) last.current = e.target;
    };
    // A press on nothing in particular lets go of what had the focus.
    const drop = () => {
      if (document.activeElement === document.body) last.current = null;
    };
    // After the browser has finished moving the focus, or it goes on into the frame.
    const left = () => window.setTimeout(giveBack);
    document.addEventListener("focusin", note);
    document.addEventListener("pointerup", drop);
    window.addEventListener("blur", left);
    return () => {
      document.removeEventListener("focusin", note);
      document.removeEventListener("pointerup", drop);
      window.removeEventListener("blur", left);
    };
  }, []);

  const prompt = `Build my ${site.ask} from the some-uiux ${site.title} template. If this project has no components.json, set up shadcn/ui first. Run npx shadcn@latest add ${SITE_URL}/r/${site.name}.json, read ${SITE_URL}/docs/md/${site.slug}.md for how to use it, then ask me for my copy, photos and colours. Find more parts in ${SITE_URL}/llms.txt`;

  return (
    <section ref={root} className="home-hero site-g" style={groundVars(site.ground)}>
      {!past && <HeadGround ground={site.ground} />}
      <h1 className="home-title">
        <span>Your agent’s UI kit</span>
        <span>
          for <span className="sr-only">{list(sites.map((s) => s.phrase))}</span>
          <span key={site.slug} aria-hidden="true" data-new={m.prev === null ? undefined : ""} className="home-word">
            {site.phrase}
          </span>
        </span>
      </h1>

      <Kinds sites={sites} want={m.want} pick={m.pick} hold={m.hold} />

      <div className="home-screen" {...m.hold}>
        <div className="site-window home-window" data-live={m.ready ? "" : undefined}>
          {m.framed && (
            <iframe
              key={m.key}
              ref={frame}
              src={`/preview/${site.slug}/${site.n}?theme=${m.theme}`}
              title={`${site.title}, running`}
              inert={!m.woken}
              onLoad={(e) => {
                window.clearTimeout(settle.current);
                // Offline this is the browser's own error page, which cannot be read: the picture stays.
                if (!e.currentTarget.contentDocument) return;
                settle.current = window.setTimeout(m.onReady, DRAW_MS);
              }}
            />
          )}
          {[m.prev, m.at].map(
            (i) =>
              i !== null && (
                <span key={sites[i].slug} className="site-poster site-pic" data-in={i === m.at && m.prev !== null ? "" : undefined} data-out={i !== m.at ? "" : undefined}>
                  <ThingPic thing={sites[i]} sizes="100vw" first={i === 0} />
                </span>
              ),
          )}
          {!m.woken && (
            <button
              ref={waker}
              type="button"
              className="site-wake"
              onClick={m.wake}
            >
              <span>
                <Icon name="pointer" />
                Use it here
              </span>
            </button>
          )}
        </div>
        <div className="home-under">
          <NextLink href={`/docs/${site.slug}`} className="site-link">
            {site.title}
            <Icon name="right" />
          </NextLink>
          <p className="max-[719px]:hidden">
            {site.items} kit items, {site.files} files in your repo
          </p>
          <span className="flex-1" />
          <span data-all="">
            <NextLink href="/templates" className="site-link">
              All {templates} templates
            </NextLink>
          </span>
          <span className="flex">
            {/* Always laid out, so nothing beside it moves when the page finds out that it may move. */}
            <button
              type="button"
              className="site-ib motion-reduce:hidden"
              style={m.canMove ? undefined : { visibility: "hidden" }}
              onClick={m.toggle}
              aria-label={m.stopped ? "Go through the kinds of site" : "Stay on this site"}
              title={m.stopped ? "Go through the kinds of site" : "Stay on this site"}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="site-ic">
                {m.stopped ? <path d="M8 5.5v13l10.5-6.5Z" /> : <path d="M9 6v12M15 6v12" />}
              </svg>
            </button>
            <a href={`/preview/${site.slug}/${site.n}`} target="_blank" rel="noopener" className="site-ib" aria-label={`Open ${site.title} in a new tab`} title="Open in a new tab">
              <Icon name="out" />
            </a>
          </span>
        </div>
      </div>

      <div className="home-hand">
        {lead}
        {/* A press in here means this site is the one: what is being read, selected or copied never changes after it. */}
        <div {...m.hold} onPointerDown={m.stay}>
          <HandOver site={site} prompt={prompt} skills={skills} onTake={m.stay} />
        </div>
      </div>
    </section>
  );
}

/** The kinds of site: one choice out of many, so one tab stop and the arrow keys. A swipeable row on a phone. */
function Kinds({ sites, want, pick, hold }: { sites: HomeSite[]; want: number; pick: (i: number) => void; hold: ReturnType<typeof useMachine>["hold"] }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => centreInRow(row.current, row.current?.children[want]), [want]);
  const onKey = (e: KeyboardEvent) => {
    const n = sites.length;
    const to = { ArrowRight: want + 1, ArrowDown: want + 1, ArrowLeft: want - 1, ArrowUp: want - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const i = (to + n) % n;
    pick(i);
    (row.current?.children[i] as HTMLElement | undefined)?.focus({ preventScroll: true });
  };
  return (
    <div ref={row} role="radiogroup" aria-label="Kind of site" className="home-kinds" onKeyDown={onKey} {...hold}>
      {sites.map((s, i) => (
        <button key={s.slug} type="button" role="radio" aria-checked={i === want} tabIndex={i === want ? 0 : -1} onClick={() => pick(i)}>
          {s.phrase[0].toUpperCase() + s.phrase.slice(1)}
        </button>
      ))}
    </div>
  );
}
