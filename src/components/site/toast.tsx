"use client";

import { useEffect, useRef } from "react";

/** A button in a message: "Reload". */
interface Act {
  label: string;
  act: () => void;
}
let listener: ((text: string, act?: Act) => void) | null = null;
/** One short message at the foot of the screen, read out politely: "Command copied". With a button it stays longer. */
export const toast = (text: string, act?: Act) => {
  listener?.(text, act);
  // Everything outside an open sheet is inert, this message too: the sheet says it to screen readers itself.
  const said = [...document.querySelectorAll("dialog[open] > [data-said]")].at(-1);
  if (said) said.textContent = text;
};

/**
 * Mounted once by SiteShell. A popover, so it shows over an open sheet too. Where it would lie on the page's big name it
 * stands under the header instead.
 */
export function Toast() {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let timer = 0;
    listener = (text, act) => {
      const box = el.current;
      if (!box) return;
      box.textContent = text;
      delete box.dataset.up;
      box.toggleAttribute("data-act", Boolean(act));
      if (act) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = act.label;
        button.onclick = act.act;
        box.append(button);
      }
      if (box.showPopover) {
        box.hidePopover();
        box.showPopover();
      }
      const at = box.getBoundingClientRect();
      for (const name of document.querySelectorAll("h1")) {
        const r = name.getBoundingClientRect();
        if (r.left < at.right && r.right > at.left && r.top < at.bottom && r.bottom > at.top) box.dataset.up = "";
      }
      requestAnimationFrame(() => (box.dataset.on = ""));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => delete box.dataset.on, act ? 12000 : 2600);
    };
    return () => {
      listener = null;
      window.clearTimeout(timer);
    };
  }, []);
  return <div ref={el} popover="manual" role="status" className="site-toast site-g" />;
}
