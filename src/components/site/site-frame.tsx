import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { EarlySearch } from "./early-search";
import { SiteFooter } from "./site-footer";
import { siteNav } from "./site-nav";
import { SiteShell } from "./site-shell";

/**
 * The site's frame for a layout: skip link, header, <main id="main">, footer, search, menu and the saved list. Everything in
 * it has the site's font and tokens; a demo drawn in the page goes into a `.site-demo` box.
 */
export function SiteFrame({ children, mainClassName }: { children: ReactNode; mainClassName?: string }) {
  return (
    <SiteShell nav={siteNav()}>
      <EarlySearch />
      <main id="main" tabIndex={-1} className={cn("flex-1 outline-none", mainClassName)}>
        {children}
      </main>
      <SiteFooter />
    </SiteShell>
  );
}
