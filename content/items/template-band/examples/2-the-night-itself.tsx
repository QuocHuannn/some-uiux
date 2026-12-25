"use client";

import { useEffect, useState } from "react";
import { BandTemplate, type BandTemplateProps } from "@/components/ui/some-uiux/blocks/templates/band/band";
import { TOWNS, demoShows, type Order, type Show } from "@/components/ui/some-uiux/blocks/templates/band/band-data";

export const title = "The night itself";
export const flush = true;

/** Half past five on the day of the Leipzig show, opened on a phone in the tram: three tickets left, and somebody else wants them too. */
const NOW = new Date("2027-05-14T15:30:00Z");
const TODAY = "2027-05-14";
const LEIPZIG = `leipzig-${TODAY.slice(5)}`;

/** The list fails once, and the first order loses the race for two of the last three tickets. */
function busyNight(): Pick<Required<BandTemplateProps>, "getShows" | "onOrder"> {
  let asked = 0;
  let left = 3;
  let raced = false;
  return {
    getShows: async () => {
      // Offline for the first answer, however often a first render asks for it.
      const at = performance.now();
      asked ||= at;
      await new Promise((done) => setTimeout(done, 600));
      if (at - asked < 300) throw new Error("offline");
      return demoShows("2027-05-10").map((s): Show => (s.town.name === "Leipzig" ? { ...s, id: LEIPZIG, day: TODAY, sold: s.capacity - left } : s));
    },
    onOrder: async (order: Order) => {
      await new Promise((done) => setTimeout(done, 900));
      const tickets = order.lines.find((l) => l.id === `show:${LEIPZIG}`)?.count ?? 0;
      if (tickets && !raced) {
        raced = true;
        left = 1;
        throw new Error("Two of those three tickets went while you were typing. One is left. Nothing was paid.");
      }
      if (tickets > left) throw new Error("That one went as well. Nothing was paid.");
      left -= tickets;
      return "DL-00417";
    },
  };
}

export default function Example() {
  const [night] = useState(busyNight);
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

  if (where === "frame") return <BandTemplate {...night} now={NOW} defaultShow={LEIPZIG} defaultTown={TOWNS.find((t) => t.name === "Prague")} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="The night itself preview" src={`/preview/template-band/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
