"use client";

import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { DocsSidebar, type DocsFilter, type DocsPage, type DocsSection } from "@/components/ui/some-uiux/blocks/sidebar/sidebar-docs";
import { Sidebar, SidebarContent, SidebarFooter, SidebarProvider, SidebarReveal, SidebarTrigger } from "@/components/ui/some-uiux/blocks/sidebar/sidebar";
import { Mark } from "@/components/site/brand";
import { useIsMac } from "@/components/site/client-hooks";
import type { NavCount, SiteCounts } from "@/components/site/site-data";
import { rememberPage } from "@/components/site/recent-pages";
import { ALL_TEMPLATES_HREF } from "@/components/site/site-links";
import { SiteSearch, SiteTopBar } from "@/components/site/site-top-bar";
import { SearchOpener } from "@/components/site/search-state";
import { NextLink } from "./next-link";

/**
 * The sidebar as the layout sends it: sections and categories as they are, each page a tuple of its slug, title and a 1
 * when it is new. The shell turns them into DocsSidebar rows (href /docs/<slug>).
 */
export type DocsNav = {
  id: string;
  label: string;
  href?: string;
  categories: { id: string; label: string; href: string; pages: [slug: string, title: string, isNew?: 0 | 1][] }[];
}[];

export interface DocsShellProps {
  nav: DocsNav;
  templates: NavCount[];
  /** The groups' page counts and how many pages the newest release added. */
  counts: SiteCounts;
  /** A public repository: shows the GitHub button. */
  repoUrl?: string;
  /** Under the page, beside the sidebar (the site footer). */
  footer?: ReactNode;
  children: ReactNode;
}

const FILTERS: DocsFilter[] = [
  { id: "all", label: "All", match: () => true },
  { id: "new", label: "New", match: (p) => Boolean(p.isNew), expand: true, dot: "#10b981" },
];

/** The header link a sidebar section belongs to; the Docs section is the header's Docs. */
const HEADER_HREF: Record<string, string> = { components: "/docs/group/components", blocks: "/docs/group/blocks", templates: ALL_TEMPLATES_HREF, flows: "/flows" };

/** After a page's name in the sidebar: the New dot. */
const sidebarMark = (p: DocsPage) => (
  <>
    {p.isNew && (
      <span title="New" className="size-1.5 shrink-0 rounded-full bg-emerald-500">
        <span className="sr-only">New</span>
      </span>
    )}
  </>
);

/**
 * The docs frame: the site header (the homepage's, so nothing moves between them), the sidebar, the page and the footer.
 *
 * The gallery has its own category index beside its grid, so there the sidebar starts hidden (the reveal button by the
 * logo brings it back) and remembers its own state: opening it in the gallery leaves every other page as it was, and
 * the server HTML of the gallery already paints it hidden, so it never flashes open.
 */
export function DocsShell({ nav, templates, counts, repoUrl, footer, children }: DocsShellProps) {
  const pathname = usePathname();
  const gallery = pathname.replace(/\/+$/, "") === "/docs/gallery";
  const sections = useMemo<DocsSection[]>(
    () =>
      nav.map((s) => ({
        ...s,
        categories: s.categories.map((c) => ({ ...c, pages: c.pages.map(([id, label, isNew]) => ({ id, label, href: `/docs/${id}`, isNew: isNew === 1 })) })),
      })),
    [nav],
  );
  // A page slug, or the category id on a group page.
  const current = pathname.replace(/^\/docs\/(group\/)?/, "").replace(/\/+$/, "");
  const section = nav.find((s) => s.categories.some((c) => c.id === current || c.pages.some(([slug]) => slug === current)));
  // An item page is a page under its section, so the header marks Components on /docs/date-picker, not Docs.
  const headerHref = section && HEADER_HREF[section.id] ? `${HEADER_HREF[section.id]}/${current}` : pathname;
  const isItem = section !== undefined && section.id !== "docs" && !pathname.startsWith("/docs/group/");
  useEffect(() => {
    if (isItem) rememberPage(current);
  }, [isItem, current]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const mac = useIsMac();

  return (
    <SearchOpener.Provider
      value={(q) => {
        setSearchQuery(q ?? "");
        setSearchOpen(true);
      }}
    >
      <a
        href="#main"
        className="sr-only rounded-lg bg-background px-3 py-2 text-[14px] font-medium shadow-[0_0_0_2px_var(--ring)] focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        Skip to content
      </a>
      <SidebarProvider storageKey={gallery ? "docs-sidebar-gallery" : "docs-sidebar"} defaultCollapsed={gallery} className="flex-col">
        <SiteTopBar
          leading={
            <>
              {/* A word beside the icon, so it reads apart from the menu button at the other end of the bar. */}
              {/* Under 380px the word would push the bar past the screen, so it goes and the button is a 44px square. */}
              <SidebarTrigger className="md:hidden max-[380px]:pointer-coarse:[&_button]:px-3.5" label="Pages: open navigation" look="field">
                <span className="max-[380px]:sr-only">Pages</span>
              </SidebarTrigger>
              {/* Only while the sidebar is hidden on a wide screen: brings it back, beside the logo, clear of the page. */}
              <SidebarReveal />
            </>
          }
          currentHref={headerHref}
          templates={templates}
          counts={counts}
          onSearch={() => setSearchOpen(true)}
          repoUrl={repoUrl}
          cta={{ label: "Get started", href: "/docs/installation" }}
          solid
        />
        <div className="flex w-full flex-1 items-start">
          <Sidebar label="Docs navigation" collapsible="offcanvas" width={242} top={64} sheetHeader={<Mark />}>
            <SidebarContent className="gap-0 p-0">
              <DocsSidebar
                sections={sections}
                current={current}
                filters={FILTERS}
                chips={4}
                renderMark={sidebarMark}
                onSearch={() => setSearchOpen(true)}
                searchLeading={<SidebarTrigger look="field" labels={{ collapse: "Collapse sidebar", expand: "Expand sidebar" }} />}
                isMac={mac}
                storageKey="docs-nav"
                lazy
                linkAs={NextLink}
                // Not "Docs": the footer has a "Docs" column, and landmarks need distinct names.
                label="Library"
                className="px-3 pt-3"
              />
            </SidebarContent>
            <SidebarFooter className="border-t-0 p-3 pt-0">
              <NextLink
                href="/docs/whats-new"
                aria-current={pathname === "/docs/whats-new" ? "page" : undefined}
                className="flex h-10 items-center gap-2 rounded-xl border bg-card px-3 text-[13px] font-medium whitespace-nowrap shadow-[0_1px_2px_rgb(0_0_0/0.04)] hover:bg-muted/50 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:bg-muted"
              >
                <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-500" />
                What&rsquo;s new
                <span className="ml-auto text-[12px] font-normal text-muted-foreground tabular-nums">{counts.new} new</span>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 text-muted-foreground">
                  <path d="M6 4l4 4-4 4" />
                </svg>
              </NextLink>
            </SidebarFooter>
          </Sidebar>
          <div className="min-w-0 flex-1">
            <main id="main" tabIndex={-1} className="relative outline-none">
              {children}
            </main>
            {footer}
          </div>
        </div>
      </SidebarProvider>
      <SiteSearch
        open={searchOpen}
        onOpenChange={(o) => {
          setSearchOpen(o);
          // The next ⌘K opens empty.
          if (!o) setSearchQuery("");
        }}
        initialQuery={searchQuery}
      />
    </SearchOpener.Provider>
  );
}
