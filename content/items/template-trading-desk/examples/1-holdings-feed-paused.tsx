"use client";

import { useEffect, useState } from "react";
import { TradingDeskTemplate } from "@/components/ui/some-uiux/blocks/templates/trading-desk/trading-desk";

export const title = "Holdings, feed paused";
export const flush = true;

const HEIGHT = "h-[var(--su-full-h,var(--su-showcase-h,720px))]";

/**
 * The template's breakpoints are media queries, so the docs card shows it in its own frame (this same example
 * at /preview/template-trading-desk/1), where the viewport is the card's width, like a real narrow window.
 */
export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the frame check needs the browser
    setWhere(window.self !== window.top ? "frame" : "page");
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  if (where === "frame") {
    return (
      <div className={HEIGHT}>
        <TradingDeskTemplate layout="fill" embedded labelPrefix="Preview" defaultPage="holdings" live={false} />
      </div>
    );
  }
  return (
    <div className={HEIGHT}>
      {where === "page" && <iframe title="Trading Desk holdings preview" src={`/preview/template-trading-desk/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
