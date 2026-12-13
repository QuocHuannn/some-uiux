"use client";

import { useEffect, useRef, useState } from "react";
import { StorefrontTemplate } from "@/components/ui/some-uiux/templates/storefront/storefront";

export const title = "Storefront";
export const flush = true;

/**
 * A whole store, so the docs card shows it in a frame of its own: its breakpoints follow the card's width, like
 * the store would in a window that size. Inside that frame (and in the card's Tablet / Phone views) it renders
 * the template itself, filling the frame.
 */
export default function StorefrontExample() {
  const [framed, setFramed] = useState<boolean | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- window.top is only readable after mount
  useEffect(() => setFramed(window.self !== window.top), []);

  // Keep the frame's theme in step with the page.
  useEffect(() => {
    if (framed !== false) return;
    const root = document.documentElement;
    const sync = () => frame.current?.contentDocument?.documentElement.classList.toggle("dark", root.classList.contains("dark"));
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    frame.current?.addEventListener("load", sync);
    return () => mo.disconnect();
  }, [framed]);

  if (framed)
    return (
      <div className="h-dvh">
        <StorefrontTemplate layout="fill" labelPrefix="Storefront" />
      </div>
    );
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {framed === false && (
        <iframe
          ref={frame}
          title="Storefront preview"
          src={`/preview/template-storefront/0?theme=${document.documentElement.classList.contains("dark") ? "dark" : "light"}`}
          className="block h-full w-full border-0 bg-background"
        />
      )}
    </div>
  );
}
