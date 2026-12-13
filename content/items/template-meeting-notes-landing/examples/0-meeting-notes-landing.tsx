"use client";

import { useEffect, useState } from "react";
import { MeetingNotesLandingTemplate } from "@/components/ui/some-uiux/blocks/templates/meeting-notes-landing";

export const title = "Meeting Notes Landing";
export const flush = true;

/**
 * The template's breakpoints are media queries, so the docs card shows it in its own frame (this same example at
 * /preview/template-meeting-notes-landing/0), where the viewport is the card's width and the window scrolls, like a real page.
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

  if (where === "frame") return <MeetingNotesLandingTemplate />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Meeting Notes Landing preview" src={`/preview/template-meeting-notes-landing/0?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
