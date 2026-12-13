"use client";

import { useEffect, useState } from "react";
import { CommerceAppTemplate } from "@/components/ui/some-uiux/templates/commerce-app/commerce-app";

/** The demo photos are files of this site, not part of the template: pass your own by image key. */
const DEMO_IMAGES: Record<string, string> = Object.fromEntries(
  ["ripple", "moth", "dune", "pebble", "coral", "tide", "fold", "lattice", "halo", "globe-bulb", "spare-shade", "cap"].map((k) => [k, `/demo/commerce-app/${k}.webp`]),
);

export const title = "Commerce App";
export const flush = true;

/**
 * A whole page, so the docs card shows it in a frame of its own (this same example at /preview/template-commerce-app/0): its
 * breakpoints follow the card's width, like the page would in a window that size.
 */
export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the frame context on mount
    setWhere(window.self !== window.top ? "frame" : "page");
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  if (where === "frame")
    return (
      <div className="h-dvh">
        <CommerceAppTemplate layout="fill" labelPrefix="Commerce App" images={DEMO_IMAGES} />
      </div>
    );
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Commerce App preview" src={`/preview/template-commerce-app/0?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
