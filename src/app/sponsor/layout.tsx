import type { ReactNode } from "react";
import { LandingHeader } from "@/components/landing/landing-header";
import { groupCounts, templateNav } from "@/components/site/site-data";
import { SiteFooter } from "@/components/site/site-footer";
import { REPO_URL } from "@/lib/site";

/** The /sponsor page: the site header, the page, the site footer. */
export default function SponsorLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only rounded-lg bg-background px-3 py-2 text-[14px] font-medium shadow-[0_0_0_2px_var(--ring)] focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        Skip to content
      </a>
      <LandingHeader templates={templateNav()} repoUrl={REPO_URL} counts={groupCounts()} currentHref="/sponsor" />
      <main id="main" tabIndex={-1} className="overflow-x-clip outline-none">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
