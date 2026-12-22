import type { ReactNode } from "react";
import { DocsShell, type DocsNav } from "@/components/docs/docs-shell";
import { groupCounts, templateNav } from "@/components/site/site-data";
import { REPO_URL } from "@/lib/site";
import { ALL_TEMPLATES_HREF } from "@/components/site/site-links";
import { SiteFooter } from "@/components/site/site-footer";
import { PAGES } from "@/content/index.generated";
import { visibleNav } from "@/lib/docs";

export default function DocsLayout({ children }: { children: ReactNode }) {
  // Each page as a short tuple: this is sent with every docs page, and the shell rebuilds the sidebar rows from it.
  const nav: DocsNav = visibleNav().map((s) => ({
    id: s.id,
    label: s.label,
    // Templates has no section page in the docs: its page is /templates, by kind of site.
    href: s.href ?? (s.id === "templates" ? ALL_TEMPLATES_HREF : undefined),
    categories: s.categories.map((c) => ({
      id: c.id,
      label: c.label,
      href: c.href,
      pages: c.pages.map((slug) => {
        const p = PAGES[slug];
        return p.isNew ? [slug, p.title, 1] : [slug, p.title];
      }),
    })),
  }));
  return (
    <DocsShell nav={nav} templates={templateNav()} counts={groupCounts()} repoUrl={REPO_URL} footer={<SiteFooter />}>
      {children}
    </DocsShell>
  );
}
