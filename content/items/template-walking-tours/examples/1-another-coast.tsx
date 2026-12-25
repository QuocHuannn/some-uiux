"use client";

import { useEffect, useState } from "react";
import { WalkingToursTemplate } from "@/components/ui/some-uiux/blocks/templates/walking-tours/walking-tours";
import { COAST, demoDepartures, demoOnBook, type Booking, type Departure } from "@/components/ui/some-uiux/blocks/templates/walking-tours/walking-tours-data";

/** One place is taken by somebody else while the first form is being filled in, so the first try is refused. */
let refused = "";
async function getDepartures(today: string): Promise<Departure[]> {
  await new Promise((done) => setTimeout(done, 500));
  return demoDepartures(COAST, today).map((d) => (d.id === refused ? { ...d, booked: d.places - 1, ownRooms: 0 } : d));
}
async function onBook(b: Omit<Booking, "reference">): Promise<string> {
  if (refused) return demoOnBook(COAST, b);
  await new Promise((done) => setTimeout(done, 900));
  refused = b.departure;
  throw new Error("Somebody booked while you were typing. Nothing was paid. The numbers above are up to date now, so look again and send it once more.");
}

export const title = "Another coast";
export const flush = true;

/** A whole page, so the docs card shows it in a frame of its own (this same example at /preview/template-walking-tours/1). */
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

  if (where === "frame") return <WalkingToursTemplate operator={COAST} getDepartures={getDepartures} onBook={onBook} defaultLegs={{ ten: 165, limit: 480 }} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Another coast preview" src={`/preview/template-walking-tours/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
