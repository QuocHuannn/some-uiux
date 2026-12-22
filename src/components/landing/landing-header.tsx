"use client";

import { useEffect, useState } from "react";
import type { NavCount, SiteCounts } from "@/components/site/site-data";
import { SiteSearch, SiteTopBar } from "@/components/site/site-top-bar";

/** What the early script leaves behind: call it to stop it listening; true when ⌘K was pressed meanwhile. */
declare global {
  interface Window {
    __suEarlySearch?: () => boolean;
  }
}
/** Runs as the HTML arrives: remembers a ⌘K or Ctrl+K pressed before the page has its own listener. */
const EARLY_SEARCH = `(()=>{let hit=false;const on=e=>{if((e.metaKey||e.ctrlKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==="k"){e.preventDefault();hit=true}};document.addEventListener("keydown",on);window.__suEarlySearch=()=>{document.removeEventListener("keydown",on);return hit}})()`;

/**
 * The site header on the homepage: the same bar as the docs, with the search button and Get started. SiteSearch only
 * listens for ⌘K until it is opened (the palette is a chunk of its own), so it is here from the start.
 */
export function LandingHeader({ templates, repoUrl, counts, currentHref = "/" }: { templates: NavCount[]; repoUrl?: string; counts?: SiteCounts; currentHref?: string }) {
  const [open, setOpen] = useState(false);
  // SiteSearch is listening by now (a child's effects run first), so it gets the early press as if it came just now.
  useEffect(() => {
    const early = window.__suEarlySearch;
    delete window.__suEarlySearch;
    if (early?.()) document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true, cancelable: true }));
  }, []);
  return (
    <>
      {/* Only the server's HTML runs it; a page reached by a link has its listener already, so there it is inert data. */}
      <script type={typeof window === "undefined" ? undefined : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: EARLY_SEARCH }} />
      <SiteTopBar currentHref={currentHref} templates={templates} onSearch={() => setOpen(true)} repoUrl={repoUrl} counts={counts} cta={{ label: "Get started", href: "/docs/installation" }} />
      <SiteSearch open={open} onOpenChange={setOpen} />
    </>
  );
}
