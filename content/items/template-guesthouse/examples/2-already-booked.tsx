"use client";

import { useEffect, useState } from "react";
import { GuesthouseTemplate } from "@/components/ui/some-uiux/blocks/templates/guesthouse/guesthouse";
import type { Stay } from "@/components/ui/some-uiux/blocks/templates/guesthouse/guesthouse-data";

export const title = "Two rooms, already booked";
export const flush = true;

/** The link in the booking mail, opened ten days ahead by a family of four: two rooms on one landing, still free to change. */
const NOW = new Date("2027-02-09T14:20:00Z");
const STAY: Stay = {
  reference: "CP-20418",
  pieces: [
    { room: "loft", from: "2027-02-19", to: "2027-02-22" },
    { room: "twins", from: "2027-02-19", to: "2027-02-22" },
  ],
  party: { adults: 2, children: 2, dog: false, noStairs: false },
  name: "Tomasz Wrona",
  email: "t.wrona@mail.example",
  arrival: "18:30",
  note: "The little one can’t have nuts.",
  total: 1000,
  deposit: 350,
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

  if (where === "frame") return <GuesthouseTemplate defaultStay={STAY} now={NOW} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Two rooms, already booked preview" src={`/preview/template-guesthouse/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
