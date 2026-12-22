"use client";

import { useEffect, useState } from "react";
import { PropertyListingsTemplate } from "@/components/ui/some-uiux/blocks/templates/property-listings/property-listings";

export const title = "Property Listings";
export const flush = true;

/**
 * A whole site, so the docs card shows it in a frame of its own (this same example at /preview/template-property-listings/0):
 * its breakpoints follow the card's width, and its addresses (#home/…) stay inside the frame.
 */
export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    // Framed by the docs card, or opened on its own: either way the window is the page.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads where it runs on mount
    setWhere(window.self !== window.top || location.pathname.startsWith("/preview/") ? "frame" : "page");
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  if (where === "frame") return <PropertyListingsTemplate />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Property Listings preview" src={`/preview/template-property-listings/0?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
