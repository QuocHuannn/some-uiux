"use client";

import { useEffect, useState } from "react";
import { CasebookLandingTemplate } from "@/components/ui/some-uiux/template-casebook-landing/casebook-landing";

export const title = "Analyst Archive Landing";
export const flush = true;

/**
 * The template's breakpoints are media queries, so the docs card shows it in its own frame (this same example at
 * /preview/template-casebook-landing/0), where the viewport is the card's width and the window scrolls, like a real page.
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

  if (where === "frame") return <CasebookLandingTemplate />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Analyst Archive Landing preview" src={`/preview/template-casebook-landing/0?theme=${theme}`} className="block size-full border-0 bg-background outline-none focus:outline-solid focus:outline-2 focus:-outline-offset-2 focus:outline-ring" />}
    </div>
  );
}
