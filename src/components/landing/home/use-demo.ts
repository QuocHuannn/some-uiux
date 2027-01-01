"use client";

import { useEffect, useEffectEvent, useRef, useState, type RefObject, type SyntheticEvent } from "react";
import { useSiteTheme } from "@/components/site/client-hooks";
import type { HomeSite } from "../data";
import { PHONE, stillOf } from "./still";

/** A picture slower than this does not hold a press on a tab back, ms. */
const PATIENCE_MS = 400;
/** The time the new picture gets before the live page starts under it. */
const SETTLE_MS = 500;
/** How long a page gets to draw itself after it has loaded, before it takes the picture's place. */
const DRAW_MS = 450;

const savesData = () => Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

/**
 * The demo on the first screen: which site is in the window, and whether the visitor is using it. The picture comes with the
 * HTML; the live page takes its place once this one is idle, and takes the pointer and the keyboard only when asked to, so
 * that scrolling over it scrolls the page. With data saving on it starts only then. `waker`: the button that asks.
 */
export function useDemo(sites: HomeSite[], frame: RefObject<HTMLIFrameElement | null>, waker: RefObject<HTMLButtonElement | null>) {
  const theme = useSiteTheme();
  const [{ at, prev }, set] = useState<{ at: number; prev: number | null }>({ at: 0, prev: null });
  /** The site asked for while its picture is on its way. */
  const [asked, setAsked] = useState<number | null>(null);
  const [started, setStarted] = useState(false);
  /** For which site the live page is in the window, and for which it has drawn itself. */
  const [framed, setFramed] = useState<string | null>(null);
  const [live, setLive] = useState<string | null>(null);
  const [woken, setWoken] = useState(false);
  /** The site that has been used: its page fills the window from then on, and no longer has the size of its picture. */
  const [used, setUsed] = useState<string | null>(null);
  const settle = useRef(0);
  useEffect(() => () => window.clearTimeout(settle.current), []);
  const key = `${at}-${theme}`;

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

  // The page under the picture starts a moment after the picture is in, so the change itself stays smooth.
  useEffect(() => {
    if (!started) return;
    const id = window.setTimeout(() => setFramed(key), prev === null ? 0 : SETTLE_MS);
    return () => window.clearTimeout(id);
  }, [started, key, prev]);

  /** The latest press wins when two pictures are on their way; its tab answers at once. */
  const presses = useRef(0);
  const pick = async (i: number) => {
    setAsked(i);
    const press = ++presses.current;
    const still = stillOf(sites[i], theme);
    const img = new Image();
    img.src = matchMedia(PHONE).matches ? still.phone : still.wide;
    await Promise.race([img.decode().catch(() => {}), new Promise((done) => setTimeout(done, PATIENCE_MS))]);
    if (press !== presses.current) return;
    setAsked(null);
    setWoken(false);
    set((s) => (s.at === i ? s : { at: i, prev: s.at }));
  };

  // Asked for, the page gets the focus; Escape, which a page in a frame hands up, gives it back to the button. The press
  // that asked for it, where it was on the page itself, goes on to what lies under it: the first click counts.
  const pressed = useRef<[x: number, y: number] | null>(null);
  useEffect(() => {
    const el = frame.current;
    const at = pressed.current;
    pressed.current = null;
    if (!woken || !el) return;
    el.focus({ preventScroll: true });
    if (!at) return;
    const id = window.setTimeout(() => {
      // Looked up while the page still has the size it was pressed at.
      const hit = el.contentDocument?.elementFromPoint(...at)?.closest<HTMLElement>("a, button, input, select, textarea, label, summary, [role], [tabindex]");
      setUsed(key);
      hit?.focus({ preventScroll: true });
      hit?.click();
    });
    return () => window.clearTimeout(id);
  }, [woken, frame, key]);
  const sleep = () => {
    setWoken(false);
    waker.current?.focus({ preventScroll: true });
  };
  const onMessage = useEffectEvent((e: MessageEvent) => {
    if (woken && e.origin === location.origin && e.source === frame.current?.contentWindow && e.data?.type === "su-frame-key") sleep();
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
    if (woken || (now !== frame.current && now !== document.body)) return;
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
  }, [frame]);

  return {
    at,
    prev,
    want: asked ?? at,
    pick: (i: number) => void pick(i),
    theme,
    key,
    framed: framed === key,
    ready: live === key,
    onLoad: (e: SyntheticEvent<HTMLIFrameElement>) => {
      window.clearTimeout(settle.current);
      // Offline this is the browser's own error page, which cannot be read: the picture stays.
      const page = e.currentTarget.contentDocument;
      if (!page) return;
      // A scroll bar that takes room would make the page narrower than its picture.
      page.documentElement.style.scrollbarWidth = "none";
      settle.current = window.setTimeout(() => setLive(key), DRAW_MS);
    },
    woken,
    used: used === key,
    /** `at`: where on the demo it was pressed, in the window. */
    wake: (at?: [x: number, y: number]) => {
      const el = frame.current;
      const box = el?.getBoundingClientRect();
      const scale = el && box ? box.width / el.offsetWidth : 1;
      pressed.current = live === key && at && box ? [(at[0] - box.left) / scale, (at[1] - box.top) / scale] : null;
      if (!pressed.current) setUsed(key);
      setStarted(true);
      setFramed(key);
      setWoken(true);
    },
    sleep,
  };
}
