"use client";

import { useEffect, useState } from "react";
import { WorkspaceOverviewTemplate } from "@/components/ui/some-uiux/templates/ai-workspace/workspace-overview";

export const title = "Workspace Overview";
export const flush = true;

/**
 * A whole page, so the docs card shows it in a frame of its own (this same example at /preview/template-workspace-overview/0): its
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
        <WorkspaceOverviewTemplate layout="fill" labelPrefix="Workspace Overview" />
      </div>
    );
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Workspace Overview preview" src={`/preview/template-workspace-overview/0?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
