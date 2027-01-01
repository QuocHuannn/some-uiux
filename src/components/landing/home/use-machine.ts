"use client";

import { useCallback, useEffect, useRef, useState, type FocusEvent, type RefObject } from "react";
import { useSiteTheme } from "@/components/site/client-hooks";
import { thumbUrl } from "@/lib/thumbs";
import type { HomeSite } from "../data";

/** How long a running site stays on stage before the next one comes, ms, and how long a slow one is waited for. */
const STAY_MS = 7000;
const SLOW_MS = 12000;
/** A picture slower than this does not hold a press on a kind back. */
const PATIENCE_MS = 400;
/** The time the new picture gets before the live page starts under it. */
const SETTLE_MS = 500;

const REDUCED = "(prefers-reduced-motion: reduce)";
const savesData = () => Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

/**
 * The state of the first screen: which kind of site is on stage. The headline, the kinds, the window, the prompt and the
 * ground all read it, so they always speak of the same template. It goes through the kinds once by itself, until the
 * visitor chooses one, uses the site or takes the prompt; it waits while the pointer or the keyboard is on a part of it,
 * while it is off screen or in a hidden tab, and after Pause (WCAG 2.2.2). With reduced motion, or with data saving on,
 * it never moves by itself.
 */
export function useMachine(sites: HomeSite[], root: RefObject<HTMLElement | null>) {
  const theme = useSiteTheme();
  const [{ at, prev }, set] = useState<{ at: number; prev: number | null }>({ at: 0, prev: null });
  /** The kind asked for while its picture is on its way. */
  const [asked, setAsked] = useState<number | null>(null);
  const [stopped, setStopped] = useState(false);
  const [canMove, setCanMove] = useState(false);
  const [started, setStarted] = useState(false);
  const [seen, setSeen] = useState(false);
  // Apart, so a pointer passing over does not let go of a site the keyboard is still on.
  const [over, setOver] = useState(false);
  const [focused, setFocused] = useState(false);
  /** The live page has drawn itself and stands in the picture's place; for which site. */
  const [live, setLive] = useState<string | null>(null);
  /** The visitor works in the live page. */
  const [woken, setWoken] = useState(false);

  // The live page is a page of its own and must not compete with this one: it waits for an idle moment after the load.
  useEffect(() => {
    let id = 0;
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 300));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const go = () => (id = idle(() => setStarted(!savesData()), { timeout: 1500 }));
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
    return () => {
      window.removeEventListener("load", go);
      cancel(id);
    };
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const still = window.matchMedia(REDUCED);
    let inView = true;
    const update = () => {
      setSeen(inView && !document.hidden);
      setCanMove(!still.matches && !savesData());
    };
    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.intersectionRatio > 0.4 || e.intersectionRect.height > window.innerHeight * 0.5;
        update();
      },
      { threshold: [0, 0.2, 0.4, 0.6, 0.8] },
    );
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    still.addEventListener("change", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
      still.removeEventListener("change", update);
    };
  }, [root]);

  /** Fetches a site's picture (the file the window will draw), so it lands complete. */
  const fetchPicture = useCallback(
    (i: number) => {
      const { slug, n } = sites[i];
      const img = new Image();
      img.sizes = "100vw";
      img.srcset = `${thumbUrl(`${slug}/${n}-${theme}-sm.webp`)} 720w, ${thumbUrl(`${slug}/${n}-${theme}.jpg`)} 1080w`;
      return img.decode().catch(() => {});
    },
    [sites, theme],
  );

  const go = useCallback((to: number) => {
    setWoken(false);
    set((s) => (s.at === to ? s : { at: to, prev: s.at }));
  }, []);

  const key = `${at}-${theme}`;
  const running = started && canMove && seen && !stopped && !over && !focused && sites.length > 1;
  const ready = live === key;
  useEffect(() => {
    if (!running) return;
    let gone = false;
    const next = (at + 1) % sites.length;
    const picture = fetchPicture(next);
    const id = window.setTimeout(
      async () => {
        await picture;
        if (gone) return;
        go(next);
        // Once around is enough: it rests on the first.
        if (next === 0) setStopped(true);
      },
      ready ? STAY_MS : SLOW_MS,
    );
    return () => {
      gone = true;
      window.clearTimeout(id);
    };
  }, [running, ready, at, sites.length, fetchPicture, go]);

  /** The latest press wins when two pictures are on their way; its button answers at once. */
  const presses = useRef(0);
  const pick = async (i: number) => {
    setStopped(true);
    setAsked(i);
    const press = ++presses.current;
    await Promise.race([fetchPicture(i), new Promise((done) => setTimeout(done, PATIENCE_MS))]);
    if (press !== presses.current) return;
    setAsked(null);
    go(i);
  };

  // The page under the picture starts a moment after the picture is in, so the change itself stays smooth.
  const [framed, setFramed] = useState<string | null>(null);
  useEffect(() => {
    if (!started) return;
    const id = window.setTimeout(() => setFramed(key), prev === null ? 0 : SETTLE_MS);
    return () => window.clearTimeout(id);
  }, [started, key, prev]);

  return {
    at,
    prev,
    want: asked ?? at,
    theme,
    key,
    /** The live page is in the window; false while the picture is still coming in. */
    framed: framed === key,
    ready,
    onReady: () => setLive(key),
    woken,
    wake: () => {
      setStopped(true);
      setFramed(key);
      setStarted(true);
      setWoken(true);
    },
    sleep: () => setWoken(false),
    pick: (i: number) => void pick(i),
    /** The visitor is taking this site: it stays. */
    stay: () => setStopped(true),
    stopped,
    canMove,
    toggle: () => {
      setStopped(!stopped);
      // Play means now, though the pointer or the focus is still on the button.
      setOver(false);
      setFocused(false);
    },
    /** Spread on the parts a visitor works in. */
    hold: {
      onPointerEnter: () => setOver(true),
      onPointerLeave: () => setOver(false),
      // Keyboard focus only: a clicked button keeps the focus long after the visitor has moved on.
      onFocus: (e: FocusEvent) => setFocused(e.target.matches(":focus-visible")),
      onBlur: () => setFocused(false),
    },
  };
}
