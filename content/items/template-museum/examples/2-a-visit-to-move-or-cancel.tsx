"use client";

import { useEffect, useState } from "react";
import { MuseumTemplate } from "@/components/ui/some-uiux/blocks/templates/museum/museum";
import type { Visit } from "@/components/ui/some-uiux/blocks/templates/museum/museum-data";

export const title = "A visit to move or cancel";
export const flush = true;

/** What the link in the ticket mail opens, two days before: a paid visit on a late Thursday that can still be moved or paid back. */
const VISIT: Visit = {
  day: "2027-02-11",
  time: "16:30",
  party: { adult: 1, concession: 1, member: 1 },
  name: "Ikram Osei-Lund",
  email: "ikram@post.example",
  memberNumber: "204417",
  paid: 1850,
  reference: "WH-061934",
};
const NOW = new Date("2027-02-09T18:40:00Z");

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

  if (where === "frame") return <MuseumTemplate defaultVisit={VISIT} now={NOW} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Your visit preview" src={`/preview/template-museum/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
