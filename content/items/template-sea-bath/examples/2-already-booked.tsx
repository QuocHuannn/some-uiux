"use client";

import { useEffect, useState } from "react";
import { SeaBathTemplate, type Booking } from "@/components/ui/some-uiux/blocks/templates/sea-bath/sea-bath";

export const title = "Already booked";
export const flush = true;

/** The link in the booking mail, opened the day before: still free to move or to give up. */
const NOW = new Date("2027-02-19T10:20:00Z");
const BOOKING: Booking = {
  reference: "ES-2071",
  day: "2027-02-20",
  time: "14:30",
  people: 2,
  first: true,
  extras: { robe: 1, boots: 2 },
  name: "Magda Wierzbicka",
  email: "magda.w@mail.example",
  total: 4100,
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

  if (where === "frame") return <SeaBathTemplate defaultBooking={BOOKING} now={NOW} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Already booked preview" src={`/preview/template-sea-bath/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
