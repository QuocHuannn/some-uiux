"use client";

import { useEffect, useState } from "react";
import type { NavCount, SiteCounts } from "@/components/site/site-data";
import { SiteSearch, SiteTopBar } from "@/components/site/site-top-bar";

/**
 * The site header on the homepage: the same bar as the docs, with the search button and Get started. The search
 * palette is not in the server HTML (it fetches its index on first open): it mounts once the browser is idle, which also
 * arms its ⌘K shortcut, or at once when the search button is pressed.
 */
export function LandingHeader({ templates, repoUrl, counts, currentHref = "/" }: { templates: NavCount[]; repoUrl?: string; counts?: SiteCounts; currentHref?: string }) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(() => setReady(true), { timeout: 4000 });
      return () => cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => setReady(true), 2000);
    return () => clearTimeout(id);
  }, []);
  return (
    <>
      <SiteTopBar currentHref={currentHref} templates={templates} onSearch={() => setOpen(true)} repoUrl={repoUrl} counts={counts} cta={{ label: "Get started", href: "/docs/installation" }} />
      {(ready || open) && <SiteSearch open={open} onOpenChange={setOpen} />}
    </>
  );
}
