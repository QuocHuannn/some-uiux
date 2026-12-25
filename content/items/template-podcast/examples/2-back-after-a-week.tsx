"use client";

import { useEffect, useState } from "react";
import { demoSound, PodcastTemplate, THERE_IT_GOES, type Episode, type Show } from "@/components/ui/some-uiux/blocks/templates/podcast/podcast";

export const title = "Back after a week";
export const flush = true;

/** The first try finds no list, and the first Play finds no sound, as on a train. Both work the second time. */
let first = 0;
let asked = 0;
const load = async () => {
  await new Promise((r) => setTimeout(r, 900));
  // By the clock, not by counting: development runs every effect twice.
  first ||= performance.now();
  if (performance.now() - first < 600) throw new Error("offline");
  return THERE_IT_GOES;
};
const getSound = async (ep: Episode, show: Show) => {
  await new Promise((r) => setTimeout(r, 500));
  asked ||= performance.now();
  if (performance.now() - asked < 600) throw new Error("offline");
  return demoSound(ep, show);
};
const LEFT = { hum: 41, tick: 73, thud: 72, foghorn: 18 };

/**
 * A listener who comes back on a bad connection: some episodes heard, two left in the middle.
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

  if (where === "frame") return <PodcastTemplate load={load} getSound={getSound} defaultPlaces={LEFT} storageKey={null} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Back after a week preview" src={`/preview/template-podcast/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
