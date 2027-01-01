"use client";

import { useEffect, useRef } from "react";
import { NextLink } from "@/components/docs/next-link";
import { REPO_URL } from "@/lib/site";
import { GithubIcon, Mark } from "./brand";
import { Icon } from "./icons";
import { CategoryList, CategoryRow } from "./library-menu";
import { PLACES, placeOf, ThemeButton } from "./site-header";
import { Sheet } from "./sheet";
import type { SiteNav } from "./site-nav";

/**
 * The phone's menu: one sheet with the five places, then every category with its count and the prose pages. `tree`: opens
 * at the categories (the library's "Categories" button uses it: useSite().openMenu({ tree: true })).
 */
export function MenuSheet({ nav, tree, here, onClose }: { nav?: SiteNav; tree: boolean; here: string; onClose: () => void }) {
  const place = placeOf(here, nav);
  const categories = useRef<HTMLElement>(null);
  // An effect, not the ref itself: the dialog opens in Sheet's layout effect and has no layout before.
  useEffect(() => {
    if (!tree) return;
    const current = categories.current?.querySelector("[aria-current]");
    if (current) current.scrollIntoView({ block: "center" });
    else categories.current?.scrollIntoView();
  }, [tree]);
  const count: Partial<Record<string, string>> = nav
    ? { library: nav.total.toLocaleString("en"), templates: String(nav.parts.find((p) => p.label === "Templates")?.count ?? ""), news: nav.release ? `${nav.release.count} in ${nav.release.version}` : undefined }
    : {};
  return (
    <Sheet label="Menu" className="site-menu" onClose={onClose}>
      <header>
        <NextLink href="/" aria-label="some-uiux, home" className="site-logo">
          <Mark />
        </NextLink>
        <button type="button" className="site-ib" aria-label="Close the menu" data-first="" onClick={onClose}>
          <Icon name="close" />
        </button>
      </header>
      <nav aria-label="Pages">
        {PLACES.map((p) => (
          <NextLink key={p.id} href={p.href} data-big="" aria-current={place === p.id ? "page" : undefined}>
            {p.label}
            {count[p.id] && <span>{count[p.id]}</span>}
          </NextLink>
        ))}
      </nav>
      <div className="flex gap-2 px-4 pt-3 pb-4">
        <NextLink href="/docs/installation" className="site-btn flex-1" data-fill="">
          Get started
        </NextLink>
        <ThemeButton />
        <a href={REPO_URL} target="_blank" rel="noopener noreferrer" aria-label="some-uiux on GitHub" className="site-ib [&_svg]:size-[18px]">
          <GithubIcon />
        </a>
      </div>
      {nav && (
        <nav aria-label="Categories" className="site-tree" ref={categories} style={{ scrollMarginTop: "var(--site-head)" }}>
          <CategoryList parts={nav.parts} here={here} />
          <section aria-label="Docs">
            <h2>
              <CategoryRow label="Docs" href="/docs/introduction" />
            </h2>
            <ul>
              {nav.docs.map((d) => (
                <li key={d.href}>
                  <CategoryRow {...d} here={here} />
                </li>
              ))}
            </ul>
          </section>
        </nav>
      )}
    </Sheet>
  );
}
