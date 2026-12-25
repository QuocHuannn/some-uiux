"use client";

import { useEffect, useState } from "react";
import { RecipesTemplate } from "@/components/ui/some-uiux/blocks/templates/recipes/recipes";
import type { Cooking } from "@/components/ui/some-uiux/blocks/templates/recipes/use-kitchen";

export const title = "Halfway through dinner";
export const flush = true;

const KEY = "su:two-rings-halfway";

/**
 * The phone was locked and the page is opened again: the onion was done a minute ago, the rice has seven minutes left.
 * Nothing had to run in the meantime, because a timer is the moment it ends.
 */
export default function Example() {
  const [cooking] = useState<Cooking>(() => {
    const now = Date.now();
    return {
      recipe: "lentils-and-rice",
      people: 4,
      step: 4,
      started: now - 13 * 60000,
      runs: { onion: 1, rice: 1 },
      timers: [
        { id: "onion", label: "Onion", place: "left", ends: now - 65000, total: 6 * 60000 },
        { id: "rice", label: "Rice", place: "right", ends: now + 7 * 60000, total: 12 * 60000 },
      ],
    };
  });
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

  if (where === "frame") return <RecipesTemplate defaultCooking={cooking} defaultHave={["rice", "lentils", "onion"]} storageKey={KEY} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Halfway through dinner preview" src={`/preview/template-recipes/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
