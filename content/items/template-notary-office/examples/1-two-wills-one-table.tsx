"use client";

import { useEffect, useState } from "react";
import { NotaryOfficeTemplate } from "@/components/ui/some-uiux/blocks/templates/notary-office/notary-office";
import type { Visit } from "@/components/ui/some-uiux/blocks/templates/notary-office/notary-office-data";

export const title = "Two wills, one table";
export const flush = true;

/** The link in the message, opened the evening before: it is booked, and one list is still missing. */
const NOW = new Date("2027-02-11T01:20:00Z");
const VISIT: Visit = {
  reference: "TA-2116",
  act: "will",
  answers: { count: "two", witness: "staff", wait: "no" },
  slot: { day: "2027-02-11", from: "10:00" },
  minutes: 60,
  names: { you: "Ilse Marchetti", partner: "Kwabena Marchetti" },
  email: "ilse.marchetti@example.com",
  phone: "+12505550176",
  note: "",
  total: 66120,
};
const READY = ["you.id", "partner.id", "will.you.list", "will.you.executor"];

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

  if (where === "frame") return <NotaryOfficeTemplate defaultVisit={VISIT} defaultReady={READY} now={NOW} storageKey="su:notary-office:two-wills" />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Two wills, one table preview" src={`/preview/template-notary-office/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
