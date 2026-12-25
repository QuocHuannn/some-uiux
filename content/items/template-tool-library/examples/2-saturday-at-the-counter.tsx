"use client";

import { useEffect, useState } from "react";
import { ToolLibraryTemplate } from "@/components/ui/some-uiux/blocks/templates/tool-library/tool-library";
import type { Account } from "@/components/ui/some-uiux/blocks/templates/tool-library/tool-library-data";

export const title = "Saturday at the counter";
export const flush = true;

/** Opened from a reminder at twenty past ten on a Saturday, with the shed open: one thing late, one due today, one still out and one waiting on its hook. */
const NOW = new Date("2027-01-15T23:20:00Z");
const ACCOUNT: Account = {
  member: { name: "Bertie Okonjo", email: "bertie@mail.example", number: "1174", tier: "house" },
  loans: [
    { id: "L-2980", thing: "sewing", from: "2026-12-30", to: "2027-01-09", state: "out", renewed: 1 },
    { id: "L-3021", thing: "drill", from: "2027-01-09", to: "2027-01-16", state: "out", renewed: 0 },
    { id: "L-3022", thing: "loppers", from: "2027-01-13", to: "2027-01-20", state: "out", renewed: 0 },
    { id: "L-3040", thing: "carpet", from: "2027-01-16", to: "2027-01-20", state: "reserved", renewed: 0 },
  ],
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

  if (where === "frame") return <ToolLibraryTemplate defaultAccount={ACCOUNT} now={NOW} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Saturday at the counter preview" src={`/preview/template-tool-library/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
