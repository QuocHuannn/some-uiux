"use client";

import { useEffect, useRef } from "react";

/** One short message at the foot of the screen, read out politely: "Command copied". */
let listener: ((text: string) => void) | null = null;
export const toast = (text: string) => listener?.(text);

/** Mounted once by SiteShell. A popover, so it shows over an open sheet too. */
export function Toast() {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let timer = 0;
    listener = (text) => {
      const box = el.current;
      if (!box) return;
      box.textContent = text;
      if (box.showPopover) {
        box.hidePopover();
        box.showPopover();
      }
      requestAnimationFrame(() => (box.dataset.on = ""));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => delete box.dataset.on, 2600);
    };
    return () => {
      listener = null;
      window.clearTimeout(timer);
    };
  }, []);
  return <div ref={el} popover="manual" role="status" className="site-toast site-g" />;
}
