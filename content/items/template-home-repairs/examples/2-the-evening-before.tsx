"use client";

import { useEffect, useState } from "react";
import { HomeRepairsTemplate } from "@/components/ui/some-uiux/blocks/templates/home-repairs/home-repairs";
import type { Visit } from "@/components/ui/some-uiux/blocks/templates/home-repairs/home-repairs-data";

export const title = "The evening before";
export const flush = true;

/** The link in the message, opened at 19:10 the evening before: the bucket is timed to the visit, and cancelling now has a price. */
const NOW = new Date("2027-02-10T19:10:00Z");
const VISIT: Visit = {
  reference: "DO-1187",
  problem: "drip",
  answers: { where: "pipe", pipe: "lead", reach: "yes" },
  price: [9800, 16400],
  slot: { day: "2027-02-11", from: "08:00", to: "10:00", left: 1 },
  name: "Ines Farrow",
  phone: "+447700900181",
  postcode: "NE30 4PR",
  address: "14 Linskill Yard",
  note: "",
  photos: ["joint.jpg", "stop-tap.jpg"],
};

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

  if (where === "frame") return <HomeRepairsTemplate defaultVisit={VISIT} defaultDrip={{ rate: 41, vessel: "bucket" }} now={NOW} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="The evening before preview" src={`/preview/template-home-repairs/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
