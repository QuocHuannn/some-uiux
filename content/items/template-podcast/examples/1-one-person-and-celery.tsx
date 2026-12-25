"use client";

import { useEffect, useState } from "react";
import { PodcastTemplate } from "@/components/ui/some-uiux/blocks/templates/podcast/podcast";
import { CELERY } from "./celery";

export const title = "One person and celery";
export const flush = true;

/**
 * Another show by one person, in another currency, with four episodes.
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

  if (where === "frame") return <PodcastTemplate show={CELERY} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="One person and celery preview" src={`/preview/template-podcast/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
