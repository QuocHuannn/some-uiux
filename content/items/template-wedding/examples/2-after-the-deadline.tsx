"use client";

import { useEffect, useState } from "react";
import { WeddingTemplate } from "@/components/ui/some-uiux/blocks/templates/wedding/wedding";
import { HOUSEHOLDS, type Reply } from "@/components/ui/some-uiux/blocks/templates/wedding/wedding-data";

export const title = "After the deadline";
export const flush = true;

/** Six weeks to go. Answers closed at the end of April, and some rooms have been given back. */
const NOW = new Date("2027-05-06T07:30:00Z");
const PRIYA = HOUSEHOLDS.find((h) => h.code === "BOAT 052");
const ANSWER: Reply = {
  answers: { priya: { supper: "yes", wedding: "yes", swim: "no" }, "priya-guest": { supper: "no", wedding: "yes", swim: "no" } },
  dishes: { priya: "jollof", "priya-guest": "cod" },
  needs: { priya: { tags: ["vegetarian", "nuts"], other: "Cashews most of all" } },
  names: { "priya-guest": "Tomasz Wilk" },
  email: "priya@raman.example",
  note: "",
};

/** The page in the last weeks: no form, the answer as the kitchen has it, whom to ring, and the boats. */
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

  if (where === "frame") return <WeddingTemplate now={NOW} defaultFound={PRIYA && { household: PRIYA, reply: ANSWER }} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Wedding preview" src={`/preview/template-wedding/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
